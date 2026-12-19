import { type DbTransaction, db } from "@database/db";
import {
    issueAttachments,
    issueCategories,
    issueCoReporters,
    issueLikes,
    issues,
    issueUpdates,
    municipalities,
    user,
    userProfiles,
    wards,
} from "@database/tables";
import type { IssueStatus, ProgressSignal } from "@database/typebox_types/enums";
import type {
    ConfirmCoReportBody,
    CoReportedIssueItem,
    CoReportedIssueListResponse,
    CoReportedIssueQuery,
    CreateIssueBody,
    CreateIssueUpdateBody,
    IssueAttachment,
    IssueCard,
    IssueCoReporter,
    IssueCoReporterItem,
    IssueCoReporterListResponse,
    IssueDetail,
    IssueListResponse,
    IssueQuery,
    IssueUpdateListResponse,
    IssueUpdateTimelineItem,
    IssueViewerContext,
    ModerationQueueItem,
    ModerationQueueListResponse,
    MyUpdateRequestsQuery,
    NearbyDuplicateListResponse,
    NearbyDuplicateMatch,
    NearbyDuplicateQuery,
    OfficerStatusOverrideBody,
    SaveIssueDraftBody,
    UpdateCoReportSubscriptionBody,
    UpdateIssueBody,
} from "@database/typebox_types/issue_model";
import type { DeleteResponse } from "@database/typebox_types/utility_types";
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from "@error";
import {
    boundingBoxDelta,
    cleanIlike,
    geometrySql,
    haversineDistanceMeters,
    isPg,
    isSqlite,
} from "@orm/core";
import { and, asc, count, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { serializeCategorySummary } from "@/features/categories/service";
import {
    serializeMunicipalitySummary,
    serializeWardSummary,
} from "@/features/locations/service";
import { NotificationsService } from "@/features/notifications/service";
import {
    buildPaginationMeta,
    mapAuthor,
    normalizeFiles,
    normalizePagination,
    safeDeletePublicFiles,
    toFixedCoord,
    toFixedMeters,
    toNullableNumber,
    toRequiredNumber,
} from "@/features/shared/query_utils";
import { JurisdictionsService } from "@/features/users/service";
import { type UploadedImageMeta, publicImageStorage } from "@/storage";

const ACTIVE_ISSUE_STATUSES: IssueStatus[] = ["pending", "acknowledged", "in_progress"];

export function serializeAttachment(row: typeof issueAttachments.$inferSelect): IssueAttachment {
	return {
		id: row.id,
		issueId: row.issueId,
		coReportId: row.coReportId ?? null,
		issueUpdateId: row.issueUpdateId ?? null,
		uploaderId: row.uploaderId,
		storageKey: row.storageKey,
		fileUrl: row.fileUrl,
		originalFilename: row.originalFilename,
		mimeType: row.mimeType,
		fileSizeBytes: row.fileSizeBytes,
		isPrimary: Boolean(row.isPrimary),
		displayOrder: row.displayOrder,
		capturedAt: row.capturedAt ?? null,
		createdAt: row.createdAt,
	};
}

export function serializeCoReporter(row: typeof issueCoReporters.$inferSelect): IssueCoReporter {
	return {
		id: row.id,
		issueId: row.issueId,
		userId: row.userId,
		relationType: row.relationType,
		pinLatitude: toNullableNumber(row.pinLatitude),
		pinLongitude: toNullableNumber(row.pinLongitude),
		distanceMeters: toNullableNumber(row.distanceMeters),
		note: row.note ?? null,
		notificationsEnabled: Boolean(row.notificationsEnabled),
		createdAt: row.createdAt,
	};
}

export function applyStatusMilestones(
	targetStatus: IssueStatus,
	existing: {
		acknowledgedAt: Date | null;
		inProgressAt: Date | null;
		resolvedAt: Date | null;
		closedAt: Date | null;
	},
	now: Date,
): Partial<typeof issues.$inferInsert> {
	const patch: Partial<typeof issues.$inferInsert> = { status: targetStatus };
	if (targetStatus === "acknowledged" && !existing.acknowledgedAt) {
		patch.acknowledgedAt = now;
	} else if (targetStatus === "in_progress") {
		if (!existing.acknowledgedAt) patch.acknowledgedAt = now;
		if (!existing.inProgressAt) patch.inProgressAt = now;
	} else if (targetStatus === "resolved") {
		if (!existing.acknowledgedAt) patch.acknowledgedAt = now;
		if (!existing.inProgressAt) patch.inProgressAt = now;
		patch.resolvedAt = now;
	} else if (targetStatus === "rejected") {
		patch.closedAt = now;
	}
	return patch;
}

function deriveStatusFromSignal(
	signal: ProgressSignal,
	currentStatus: IssueStatus,
	isOriginalReporter: boolean,
): IssueStatus | null {
	switch (signal) {
		case "work_underway":
		case "ongoing_repair":
			return "in_progress";
		case "appears_resolved":
		case "mark_resolved":
			return "resolved";
		case "still_active_worsened":
		case "escalation":
			if (currentStatus === "resolved") return "in_progress";
			return isOriginalReporter ? currentStatus : "in_progress";
	}
}

async function allocateNextTicketNumber(tx: DbTransaction): Promise<number | undefined> {
	if (!isSqlite) return undefined;
	const [row] = await tx
		.select({ maxTicket: sql<number>`COALESCE(MAX(${issues.ticketNumber}), 1000)` })
		.from(issues);
	return Number(row?.maxTicket ?? 1000) + 1;
}

export async function hydrateIssueUpdates(
	rows: (typeof issueUpdates.$inferSelect)[],
): Promise<IssueUpdateTimelineItem[]> {
	if (rows.length === 0) return [];

	const updateIds = rows.map((r) => r.id);
	const userIds = Array.from(
		new Set(
			rows
				.flatMap((r) => [r.authorId, r.reviewedById])
				.filter((id): id is string => Boolean(id)),
		),
	);

	const [userRows, profileRows, attachmentRows] = await Promise.all([
		db.select().from(user).where(inArray(user.id, userIds)),
		db.select().from(userProfiles).where(inArray(userProfiles.userId, userIds)),
		db
			.select()
			.from(issueAttachments)
			.where(inArray(issueAttachments.issueUpdateId, updateIds))
			.orderBy(asc(issueAttachments.displayOrder), asc(issueAttachments.createdAt)),
	]);

	const profileMap = new Map(profileRows.map((p) => [p.userId, p]));
	const authorMap = new Map(userRows.map((u) => [u.id, mapAuthor(u, profileMap.get(u.id))]));

	const attachmentsByUpdate = new Map<string, IssueAttachment[]>();
	for (const att of attachmentRows) {
		if (!att.issueUpdateId) continue;
		const list = attachmentsByUpdate.get(att.issueUpdateId) ?? [];
		list.push(serializeAttachment(att));
		attachmentsByUpdate.set(att.issueUpdateId, list);
	}

	return rows.map((row) => {
		const author = authorMap.get(row.authorId);
		if (!author) {
			throw NotFoundError(`Author '${row.authorId}' not found for update '${row.id}'.`);
		}
		return {
			id: row.id,
			issueId: row.issueId,
			authorId: row.authorId,
			updateType: row.updateType,
			previousStatus: row.previousStatus ?? null,
			proposedStatus: row.proposedStatus ?? null,
			progressSignal: row.progressSignal ?? null,
			note: row.note ?? null,
			actingDepartment: row.actingDepartment ?? null,
			verificationStatus: row.verificationStatus,
			reviewedById: row.reviewedById ?? null,
			reviewedAt: row.reviewedAt ?? null,
			rejectionReason: row.rejectionReason ?? null,
			municipalNote: row.municipalNote ?? null,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
			author,
			reviewedBy: row.reviewedById ? (authorMap.get(row.reviewedById) ?? null) : null,
			attachments: attachmentsByUpdate.get(row.id) ?? [],
		};
	});
}

async function hydrateCoReporters(
	rows: (typeof issueCoReporters.$inferSelect)[],
): Promise<IssueCoReporterItem[]> {
	if (rows.length === 0) return [];

	const coReportIds = rows.map((r) => r.id);
	const userIds = Array.from(new Set(rows.map((r) => r.userId)));

	const [userRows, profileRows, attachmentRows] = await Promise.all([
		db.select().from(user).where(inArray(user.id, userIds)),
		db.select().from(userProfiles).where(inArray(userProfiles.userId, userIds)),
		db
			.select()
			.from(issueAttachments)
			.where(inArray(issueAttachments.coReportId, coReportIds))
			.orderBy(asc(issueAttachments.displayOrder), asc(issueAttachments.createdAt)),
	]);

	const profileMap = new Map(profileRows.map((p) => [p.userId, p]));
	const authorMap = new Map(userRows.map((u) => [u.id, mapAuthor(u, profileMap.get(u.id))]));
	const attachmentsByCoReport = new Map<string, IssueAttachment[]>();

	for (const att of attachmentRows) {
		if (!att.coReportId) continue;
		const list = attachmentsByCoReport.get(att.coReportId) ?? [];
		list.push(serializeAttachment(att));
		attachmentsByCoReport.set(att.coReportId, list);
	}

	return rows.map((row) => {
		const author = authorMap.get(row.userId);
		if (!author) {
			throw NotFoundError(`User '${row.userId}' not found for co-report '${row.id}'.`);
		}
		return {
			...serializeCoReporter(row),
			user: author,
			attachments: attachmentsByCoReport.get(row.id) ?? [],
		};
	});
}

export async function hydrateIssueCards(
	rows: (typeof issues.$inferSelect)[],
	viewerUserId?: string,
	distanceByIssueId?: Map<string, number>,
): Promise<IssueCard[]> {
	if (rows.length === 0) return [];

	const issueIds = rows.map((r) => r.id);
	const reporterIds = Array.from(new Set(rows.map((r) => r.reporterId)));
	const catIds = Array.from(new Set(rows.map((r) => r.categoryId)));
	const muniIds = Array.from(new Set(rows.map((r) => r.municipalityId)));
	const wardIds = Array.from(
		new Set(rows.map((r) => r.wardId).filter((id): id is string => Boolean(id))),
	);

	const [
		userRows,
		profileRows,
		catRows,
		muniRows,
		wardRows,
		attachmentRows,
		viewerLikes,
		viewerCoReports,
	] = await Promise.all([
		db.select().from(user).where(inArray(user.id, reporterIds)),
		db.select().from(userProfiles).where(inArray(userProfiles.userId, reporterIds)),
		db.select().from(issueCategories).where(inArray(issueCategories.id, catIds)),
		db.select().from(municipalities).where(inArray(municipalities.id, muniIds)),
		wardIds.length > 0
			? db.select().from(wards).where(inArray(wards.id, wardIds))
			: Promise.resolve([]),
		db
			.select()
			.from(issueAttachments)
			.where(
				and(
					inArray(issueAttachments.issueId, issueIds),
					isNull(issueAttachments.coReportId),
					isNull(issueAttachments.issueUpdateId),
				),
			)
			.orderBy(
				desc(issueAttachments.isPrimary),
				asc(issueAttachments.displayOrder),
				asc(issueAttachments.createdAt),
			),
		viewerUserId
			? db
					.select({ issueId: issueLikes.issueId })
					.from(issueLikes)
					.where(
						and(
							inArray(issueLikes.issueId, issueIds),
							eq(issueLikes.userId, viewerUserId),
						),
					)
			: Promise.resolve([]),
		viewerUserId
			? db
					.select({
						issueId: issueCoReporters.issueId,
						relationType: issueCoReporters.relationType,
					})
					.from(issueCoReporters)
					.where(
						and(
							inArray(issueCoReporters.issueId, issueIds),
							eq(issueCoReporters.userId, viewerUserId),
						),
					)
			: Promise.resolve([]),
	]);

	const profileMap = new Map(profileRows.map((p) => [p.userId, p]));
	const authorMap = new Map(userRows.map((u) => [u.id, mapAuthor(u, profileMap.get(u.id))]));
	const catMap = new Map(catRows.map((c) => [c.id, serializeCategorySummary(c)]));
	const muniMap = new Map(muniRows.map((m) => [m.id, serializeMunicipalitySummary(m)]));
	const wardMap = new Map(wardRows.map((w) => [w.id, serializeWardSummary(w)]));

	const primaryPhotoMap = new Map<string, IssueAttachment>();
	for (const att of attachmentRows) {
		if (!primaryPhotoMap.has(att.issueId)) {
			primaryPhotoMap.set(att.issueId, serializeAttachment(att));
		}
	}

	const likedSet = new Set(viewerLikes.map((l) => l.issueId));
	const coReportMap = new Map(viewerCoReports.map((c) => [c.issueId, c.relationType]));

	return rows.map((row) => {
		const reporter = authorMap.get(row.reporterId);
		const category = catMap.get(row.categoryId);
		const municipality = muniMap.get(row.municipalityId);
		if (!reporter || !category || !municipality) {
			throw NotFoundError(`Referenced entities missing for issue '${row.id}'.`);
		}

		const viewer: IssueViewerContext | undefined = viewerUserId
			? {
					isReporter: row.reporterId === viewerUserId,
					isLiked: likedSet.has(row.id),
					isCoReporter: coReportMap.has(row.id),
					coReportRelationType: coReportMap.get(row.id) ?? null,
				}
			: undefined;

		const dist = distanceByIssueId?.get(row.id);

		return {
			id: row.id,
			ticketNumber: row.ticketNumber,
			ticketCode: row.ticketCode,
			reporterId: row.reporterId,
			categoryId: row.categoryId,
			municipalityId: row.municipalityId,
			wardId: row.wardId ?? null,
			title: row.title,
			description: row.description,
			status: row.status,
			latitude: toNullableNumber(row.latitude),
			longitude: toNullableNumber(row.longitude),
			streetAddress: row.streetAddress ?? null,
			landmark: row.landmark ?? null,
			coReportersCount: row.coReportersCount,
			pendingRequestsCount: row.pendingRequestsCount,
			likesCount: row.likesCount,
			commentsCount: row.commentsCount,
			photosCount: row.photosCount,
			publishedAt: row.publishedAt ?? null,
			acknowledgedAt: row.acknowledgedAt ?? null,
			inProgressAt: row.inProgressAt ?? null,
			resolvedAt: row.resolvedAt ?? null,
			closedAt: row.closedAt ?? null,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
			reporter,
			category,
			municipality,
			ward: row.wardId ? (wardMap.get(row.wardId) ?? null) : null,
			primaryPhoto: primaryPhotoMap.get(row.id) ?? null,
			...(dist !== undefined ? { distanceMeters: Number(dist.toFixed(2)) } : {}),
			...(viewer ? { viewer } : {}),
		};
	});
}

async function validateLocationAndCategory(params: {
	categoryId: string;
	municipalityId: string;
	wardId?: string | null;
	requireWard: boolean;
}): Promise<void> {
	const [cat] = await db
		.select({ id: issueCategories.id, isActive: issueCategories.isActive })
		.from(issueCategories)
		.where(eq(issueCategories.id, params.categoryId))
		.limit(1);
	if (!cat || !cat.isActive) {
		throw NotFoundError(`Active issue category '${params.categoryId}' not found.`);
	}

	const [muni] = await db
		.select({ id: municipalities.id, isActive: municipalities.isActive })
		.from(municipalities)
		.where(eq(municipalities.id, params.municipalityId))
		.limit(1);
	if (!muni || !muni.isActive) {
		throw NotFoundError(`Active municipality '${params.municipalityId}' not found.`);
	}

	if (params.requireWard && !params.wardId) {
		throw BadRequestError("A valid wardId is required to publish an issue.");
	}

	if (params.wardId) {
		const [ward] = await db
			.select({
				id: wards.id,
				municipalityId: wards.municipalityId,
				isActive: wards.isActive,
			})
			.from(wards)
			.where(eq(wards.id, params.wardId))
			.limit(1);
		if (!ward || !ward.isActive) {
			throw NotFoundError(`Active ward '${params.wardId}' not found.`);
		}
		if (ward.municipalityId !== params.municipalityId) {
			throw BadRequestError("Selected ward does not belong to the selected municipality.");
		}
	}
}

export const IssuesService = {
	async listIssues(
		query: IssueQuery,
		viewer?: AppUser,
		options?: { forceReporterId?: string; includeDrafts?: boolean },
	): Promise<IssueListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [];

		const effectiveReporterId = options?.forceReporterId ?? query.reporterId;
		const canSeeDrafts = Boolean(
			options?.includeDrafts ||
				viewer?.isAdmin() ||
				(viewer?.isLoggedIn() && effectiveReporterId === viewer.id),
		);

		if (!canSeeDrafts) {
			conditions.push(ne(issues.status, "draft"));
		}

		if (query.municipalityId) conditions.push(eq(issues.municipalityId, query.municipalityId));
		if (query.wardId) conditions.push(eq(issues.wardId, query.wardId));
		if (query.categoryId) conditions.push(eq(issues.categoryId, query.categoryId));
		if (effectiveReporterId) conditions.push(eq(issues.reporterId, effectiveReporterId));

		if (query.status) {
			if (query.status === "draft" && !canSeeDrafts) {
				return { data: [], meta: buildPaginationMeta(0, page, limit) };
			}
			conditions.push(eq(issues.status, query.status));
		} else if (query.statuses) {
			const statusList = Array.isArray(query.statuses) ? query.statuses : [query.statuses];
			const allowedStatuses = canSeeDrafts
				? statusList
				: statusList.filter((s) => s !== "draft");
			if (allowedStatuses.length === 0) {
				return { data: [], meta: buildPaginationMeta(0, page, limit) };
			}
			conditions.push(inArray(issues.status, allowedStatuses));
		}

		if (query.pendingVerificationOnly) {
			conditions.push(sql`${issues.pendingRequestsCount} > 0`);
			conditions.push(inArray(issues.status, ACTIVE_ISSUE_STATUSES));
		}

		if (query.reporterName?.trim()) {
			const matchingUsers = await db
				.select({ id: user.id })
				.from(user)
				.where(cleanIlike(user.name, query.reporterName));
			const ids = matchingUsers.map((u) => u.id);
			if (ids.length === 0) {
				return { data: [], meta: buildPaginationMeta(0, page, limit) };
			}
			conditions.push(inArray(issues.reporterId, ids));
		}

		if (query.searchQuery?.trim()) {
			const q = query.searchQuery.trim();
			const searchOr = or(
				cleanIlike(issues.ticketCode, q),
				cleanIlike(issues.title, q),
				cleanIlike(issues.description, q),
				cleanIlike(issues.streetAddress, q),
				cleanIlike(issues.landmark, q),
			);
			if (searchOr) conditions.push(searchOr);
		}

		// Bounding box filter
		if (query.minLat !== undefined) {
			conditions.push(sql`CAST(${issues.latitude} AS REAL) >= ${query.minLat}`);
		}
		if (query.maxLat !== undefined) {
			conditions.push(sql`CAST(${issues.latitude} AS REAL) <= ${query.maxLat}`);
		}
		if (query.minLng !== undefined) {
			conditions.push(sql`CAST(${issues.longitude} AS REAL) >= ${query.minLng}`);
		}
		if (query.maxLng !== undefined) {
			conditions.push(sql`CAST(${issues.longitude} AS REAL) <= ${query.maxLng}`);
		}

		const hasRefCoords = query.latitude !== undefined && query.longitude !== undefined;
		const useTsSpatial =
			isSqlite &&
			hasRefCoords &&
			(query.radiusMeters !== undefined || query.sortBy === "nearest");

		if (hasRefCoords && query.radiusMeters !== undefined) {
			if (isPg) {
				conditions.push(
					geometrySql.withinMeters(
						issues.locationGeog,
						[query.longitude!, query.latitude!],
						query.radiusMeters,
					),
				);
			} else {
				const { dLat, dLng } = boundingBoxDelta(query.latitude!, query.radiusMeters);
				conditions.push(
					sql`${issues.latitude} IS NOT NULL AND ${issues.longitude} IS NOT NULL`,
				);
				conditions.push(
					sql`CAST(${issues.latitude} AS REAL) BETWEEN ${query.latitude! - dLat} AND ${query.latitude! + dLat}`,
				);
				conditions.push(
					sql`CAST(${issues.longitude} AS REAL) BETWEEN ${query.longitude! - dLng} AND ${query.longitude! + dLng}`,
				);
			}
		}

		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
		const isAsc = query.sortDirection === "ascending";

		// SQLite spatial radius / nearest sorting done with exact Haversine in TS
		if (useTsSpatial) {
			const allCandidates = await db.select().from(issues).where(whereClause);
			const scored: { row: typeof issues.$inferSelect; distance: number }[] = [];
			for (const row of allCandidates) {
				if (row.latitude === null || row.longitude === null) continue;
				const dist = haversineDistanceMeters(
					query.latitude!,
					query.longitude!,
					toRequiredNumber(row.latitude),
					toRequiredNumber(row.longitude),
				);
				if (query.radiusMeters !== undefined && dist > query.radiusMeters) continue;
				scored.push({ row, distance: dist });
			}

			scored.sort((a, b) => {
				if (query.sortBy === "nearest") {
					return isAsc ? b.distance - a.distance : a.distance - b.distance;
				}
				const timeA = (a.row.publishedAt ?? a.row.createdAt).getTime();
				const timeB = (b.row.publishedAt ?? b.row.createdAt).getTime();
				return isAsc ? timeA - timeB : timeB - timeA;
			});

			const totalItems = scored.length;
			const pageSlice = scored.slice(offset, offset + limit);
			const distanceMap = new Map(pageSlice.map((s) => [s.row.id, s.distance]));
			const cards = await hydrateIssueCards(
				pageSlice.map((s) => s.row),
				viewer?.id,
				distanceMap,
			);

			return {
				data: cards,
				meta: buildPaginationMeta(totalItems, page, limit),
			};
		}

		// Standard SQL ordering
		const dir = <T,>(col: T) => (isAsc ? asc(col as never) : desc(col as never));
		let orderByExprs;
		switch (query.sortBy) {
			case "most_supported":
				orderByExprs = [dir(issues.coReportersCount), dir(issues.likesCount), desc(issues.createdAt)];
				break;
			case "most_likes":
				orderByExprs = [dir(issues.likesCount), desc(issues.createdAt)];
				break;
			case "most_co_reporters":
				orderByExprs = [dir(issues.coReportersCount), desc(issues.createdAt)];
				break;
			case "most_update_requests":
				orderByExprs = [dir(issues.pendingRequestsCount), desc(issues.createdAt)];
				break;
			case "recently_resolved":
				orderByExprs = [dir(issues.resolvedAt), desc(issues.createdAt)];
				break;
			case "nearest":
				if (isPg && hasRefCoords) {
					const distExpr = geometrySql.distanceMeters(issues.locationGeog, [
						query.longitude!,
						query.latitude!,
					]);
					orderByExprs = [isAsc ? desc(distExpr) : asc(distExpr)];
				} else {
					orderByExprs = [desc(issues.publishedAt), desc(issues.createdAt)];
				}
				break;
			case "newest":
			default:
				orderByExprs = [dir(issues.publishedAt), dir(issues.createdAt)];
				break;
		}

		const [rows, totalRows] = await Promise.all([
			db
				.select()
				.from(issues)
				.where(whereClause)
				.orderBy(...orderByExprs)
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(issues).where(whereClause),
		]);

		let distanceMap: Map<string, number> | undefined;
		if (hasRefCoords) {
			distanceMap = new Map();
			for (const row of rows) {
				if (row.latitude !== null && row.longitude !== null) {
					distanceMap.set(
						row.id,
						haversineDistanceMeters(
							query.latitude!,
							query.longitude!,
							toRequiredNumber(row.latitude),
							toRequiredNumber(row.longitude),
						),
					);
				}
			}
		}

		return {
			data: await hydrateIssueCards(rows, viewer?.id, distanceMap),
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},

	async findNearbyDuplicates(
		query: NearbyDuplicateQuery,
		viewer?: AppUser,
	): Promise<NearbyDuplicateListResponse> {
		const radiusMeters = Math.min(500, Math.max(1, query.radiusMeters ?? 500));
		const maxLimit = Math.min(20, Math.max(1, query.limit ?? 10));

		const conditions = [
			eq(issues.categoryId, query.categoryId),
			inArray(issues.status, ACTIVE_ISSUE_STATUSES),
		];

		if (isPg) {
			conditions.push(
				geometrySql.withinMeters(
					issues.locationGeog,
					[query.longitude, query.latitude],
					radiusMeters,
				),
			);
		} else {
			const { dLat, dLng } = boundingBoxDelta(query.latitude, radiusMeters);
			conditions.push(sql`${issues.latitude} IS NOT NULL AND ${issues.longitude} IS NOT NULL`);
			conditions.push(
				sql`CAST(${issues.latitude} AS REAL) BETWEEN ${query.latitude - dLat} AND ${query.latitude + dLat}`,
			);
			conditions.push(
				sql`CAST(${issues.longitude} AS REAL) BETWEEN ${query.longitude - dLng} AND ${query.longitude + dLng}`,
			);
		}

		const candidates = await db
			.select()
			.from(issues)
			.where(and(...conditions));

		const scored: { row: typeof issues.$inferSelect; distance: number }[] = [];
		for (const row of candidates) {
			if (row.latitude === null || row.longitude === null) continue;
			const dist = haversineDistanceMeters(
				query.latitude,
				query.longitude,
				toRequiredNumber(row.latitude),
				toRequiredNumber(row.longitude),
			);
			if (dist <= radiusMeters) {
				scored.push({ row, distance: dist });
			}
		}

		scored.sort((a, b) => a.distance - b.distance);
		const topMatches = scored.slice(0, maxLimit);
		const distanceMap = new Map(topMatches.map((m) => [m.row.id, m.distance]));

		const cards = await hydrateIssueCards(
			topMatches.map((m) => m.row),
			viewer?.id,
			distanceMap,
		);

		const matches: NearbyDuplicateMatch[] = cards.map((card) => ({
			...card,
			distanceMeters: Number((distanceMap.get(card.id) ?? 0).toFixed(2)),
		}));

		return { matches };
	},

	async getIssueDetail(
		idOrTicket: string,
		viewer?: AppUser,
		byTicket = false,
	): Promise<IssueDetail> {
		const condition = byTicket
			? eq(issues.ticketCode, idOrTicket.toUpperCase())
			: eq(issues.id, idOrTicket);

		const [issueRow] = await db.select().from(issues).where(condition).limit(1);
		if (!issueRow) {
			throw NotFoundError(`Civic issue '${idOrTicket}' not found.`, {
				operation: "getIssueDetail",
				meta: { idOrTicket, byTicket },
			});
		}

		// Hide drafts from anyone except original reporter or admin
		if (
			issueRow.status === "draft" &&
			issueRow.reporterId !== viewer?.id &&
			!viewer?.isAdmin()
		) {
			throw NotFoundError(`Civic issue '${idOrTicket}' not found.`);
		}

		const [card] = await hydrateIssueCards([issueRow], viewer?.id);
		if (!card) {
			throw NotFoundError(`Civic issue '${idOrTicket}' could not be hydrated.`);
		}

		const [attachmentRows, timelineRows, recentCoReportRows] = await Promise.all([
			db
				.select()
				.from(issueAttachments)
				.where(eq(issueAttachments.issueId, issueRow.id))
				.orderBy(
					desc(issueAttachments.isPrimary),
					asc(issueAttachments.displayOrder),
					asc(issueAttachments.createdAt),
				),
			db
				.select()
				.from(issueUpdates)
				.where(
					and(
						eq(issueUpdates.issueId, issueRow.id),
						inArray(issueUpdates.verificationStatus, [
							"auto_approved",
							"approved",
							"pending",
						]),
					),
				)
				.orderBy(asc(issueUpdates.createdAt)),
			db
				.select()
				.from(issueCoReporters)
				.where(
					and(
						eq(issueCoReporters.issueId, issueRow.id),
						eq(issueCoReporters.relationType, "co_reporter_500m"),
					),
				)
				.orderBy(desc(issueCoReporters.createdAt))
				.limit(10),
		]);

		const [timeline, recentCoReporters] = await Promise.all([
			hydrateIssueUpdates(timelineRows),
			hydrateCoReporters(recentCoReportRows),
		]);

		const { primaryPhoto: _primaryPhoto, distanceMeters: _distanceMeters, ...cardRest } = card;

		return {
			...cardRest,
			attachments: attachmentRows.map(serializeAttachment),
			timeline,
			recentCoReporters,
		};
	},

	async createIssue(body: CreateIssueBody, authUser: AuthUser): Promise<IssueDetail> {
		await validateLocationAndCategory({
			categoryId: body.categoryId,
			municipalityId: body.municipalityId,
			wardId: body.wardId,
			requireWard: true,
		});

		const files = normalizeFiles(body.photos);
		const uploadedMeta: UploadedImageMeta[] =
			files.length > 0
				? await publicImageStorage.saveAllFilesWithMeta(files, authUser, "issues")
				: [];

		const primaryIndex = Math.min(
			Math.max(0, body.primaryPhotoIndex ?? 0),
			Math.max(0, uploadedMeta.length - 1),
		);
		const now = new Date();

		let createdId: string;
		try {
			createdId = await db.transaction(async (tx) => {
				const nextTicket = await allocateNextTicketNumber(tx);

				const [created] = await tx
					.insert(issues)
					.values({
						...(nextTicket !== undefined ? { ticketNumber: nextTicket } : {}),
						reporterId: authUser.id,
						categoryId: body.categoryId,
						municipalityId: body.municipalityId,
						wardId: body.wardId,
						title: body.title.trim(),
						description: body.description.trim(),
						status: "pending",
						latitude: toFixedCoord(body.latitude),
						longitude: toFixedCoord(body.longitude),
						locationGeog: { x: body.longitude, y: body.latitude },
						streetAddress: body.streetAddress?.trim() ?? null,
						landmark: body.landmark?.trim() ?? null,
						photosCount: uploadedMeta.length,
						publishedAt: now,
					})
					.returning();

				if (!created) {
					throw BadRequestError("Failed to create civic issue.");
				}

				if (uploadedMeta.length > 0) {
					await tx.insert(issueAttachments).values(
						uploadedMeta.map((meta, idx) => ({
							issueId: created.id,
							uploaderId: authUser.id,
							storageKey: meta.storageKey,
							fileUrl: meta.fileUrl,
							originalFilename: meta.originalFilename,
							mimeType: meta.mimeType,
							fileSizeBytes: meta.byteLength,
							isPrimary: idx === primaryIndex,
							displayOrder: idx,
							capturedAt: body.capturedAt ?? null,
						})),
					);
				}

				await tx.insert(issueUpdates).values({
					issueId: created.id,
					authorId: authUser.id,
					updateType: "initial_report",
					previousStatus: null,
					proposedStatus: "pending",
					progressSignal: null,
					note: body.description.trim(),
					verificationStatus: "auto_approved",
				});

				return created.id;
			});
		} catch (error) {
			await safeDeletePublicFiles(
				uploadedMeta.map((m) => m.storageKey),
				authUser,
			);
			throw error;
		}

		return this.getIssueDetail(createdId, authUser);
	},

	async saveDraft(body: SaveIssueDraftBody, authUser: AuthUser): Promise<IssueDetail> {
		await validateLocationAndCategory({
			categoryId: body.categoryId,
			municipalityId: body.municipalityId,
			wardId: body.wardId ?? null,
			requireWard: false,
		});

		const files = normalizeFiles(body.photos);
		const uploadedMeta: UploadedImageMeta[] =
			files.length > 0
				? await publicImageStorage.saveAllFilesWithMeta(files, authUser, "issues")
				: [];

		const primaryIndex = Math.min(
			Math.max(0, body.primaryPhotoIndex ?? 0),
			Math.max(0, uploadedMeta.length - 1),
		);

		let createdId: string;
		try {
			createdId = await db.transaction(async (tx) => {
				const nextTicket = await allocateNextTicketNumber(tx);
				const hasCoords =
					body.latitude !== undefined &&
					body.latitude !== null &&
					body.longitude !== undefined &&
					body.longitude !== null;

				const [created] = await tx
					.insert(issues)
					.values({
						...(nextTicket !== undefined ? { ticketNumber: nextTicket } : {}),
						reporterId: authUser.id,
						categoryId: body.categoryId,
						municipalityId: body.municipalityId,
						wardId: body.wardId ?? null,
						title: body.title.trim(),
						description: body.description.trim(),
						status: "draft",
						latitude: hasCoords ? toFixedCoord(body.latitude!) : null,
						longitude: hasCoords ? toFixedCoord(body.longitude!) : null,
						locationGeog: hasCoords ? { x: body.longitude!, y: body.latitude! } : null,
						streetAddress: body.streetAddress?.trim() ?? null,
						landmark: body.landmark?.trim() ?? null,
						photosCount: uploadedMeta.length,
						publishedAt: null,
					})
					.returning();

				if (!created) {
					throw BadRequestError("Failed to save issue draft.");
				}

				if (uploadedMeta.length > 0) {
					await tx.insert(issueAttachments).values(
						uploadedMeta.map((meta, idx) => ({
							issueId: created.id,
							uploaderId: authUser.id,
							storageKey: meta.storageKey,
							fileUrl: meta.fileUrl,
							originalFilename: meta.originalFilename,
							mimeType: meta.mimeType,
							fileSizeBytes: meta.byteLength,
							isPrimary: idx === primaryIndex,
							displayOrder: idx,
							capturedAt: body.capturedAt ?? null,
						})),
					);
				}

				return created.id;
			});
		} catch (error) {
			await safeDeletePublicFiles(
				uploadedMeta.map((m) => m.storageKey),
				authUser,
			);
			throw error;
		}

		return this.getIssueDetail(createdId, authUser);
	},

	async updateIssue(
		id: string,
		body: UpdateIssueBody,
		authUser: AuthUser,
	): Promise<IssueDetail> {
		const [existing] = await db.select().from(issues).where(eq(issues.id, id)).limit(1);
		if (!existing) {
			throw NotFoundError(`Civic issue '${id}' not found.`);
		}

		const isOwner = existing.reporterId === authUser.id;
		if (!isOwner && !authUser.isAdmin()) {
			throw ForbiddenError("You do not have permission to edit this issue.");
		}
		if (isOwner && !authUser.isAdmin() && existing.status !== "draft" && existing.status !== "pending") {
			throw ForbiddenError(
				"Reporters can only edit issues while they are in 'draft' or 'pending' status.",
			);
		}

		const nextCategoryId = body.categoryId ?? existing.categoryId;
		const nextMunicipalityId = body.municipalityId ?? existing.municipalityId;
		const nextWardId = body.wardId !== undefined ? body.wardId : existing.wardId;
		const nextStatus: IssueStatus = body.status ?? existing.status;

		if (existing.status !== "draft" && body.status === "draft") {
			throw BadRequestError("Published issues cannot be reverted back to draft.");
		}

		const isPublishingDraft = existing.status === "draft" && nextStatus === "pending";
		const nextTitle = body.title !== undefined ? body.title.trim() : existing.title;
		const nextDescription =
			body.description !== undefined ? body.description.trim() : existing.description;
		const nextLat =
			body.latitude !== undefined ? body.latitude : toNullableNumber(existing.latitude);
		const nextLng =
			body.longitude !== undefined ? body.longitude : toNullableNumber(existing.longitude);

		if (isPublishingDraft) {
			if (nextTitle.length < 5) {
				throw BadRequestError("Title must be at least 5 characters to publish.");
			}
			if (nextDescription.length < 10) {
				throw BadRequestError("Description must be at least 10 characters to publish.");
			}
			if (nextLat === null || nextLng === null || !nextWardId) {
				throw BadRequestError(
					"Ward, latitude, and longitude are required to publish a draft issue.",
				);
			}
		}

		await validateLocationAndCategory({
			categoryId: nextCategoryId,
			municipalityId: nextMunicipalityId,
			wardId: nextWardId,
			requireWard: nextStatus !== "draft",
		});

		const newFiles = normalizeFiles(body.addPhotos);
		const uploadedMeta =
			newFiles.length > 0
				? await publicImageStorage.saveAllFilesWithMeta(newFiles, authUser, "issues")
				: [];

		const keysToDeleteAfterCommit: string[] = [];

		try {
			await db.transaction(async (tx) => {
				if (body.removeAttachmentIds && body.removeAttachmentIds.length > 0) {
					const toRemove = await tx
						.select()
						.from(issueAttachments)
						.where(
							and(
								eq(issueAttachments.issueId, id),
								inArray(issueAttachments.id, body.removeAttachmentIds),
							),
						);

					for (const att of toRemove) {
						keysToDeleteAfterCommit.push(att.storageKey);
					}
					if (toRemove.length > 0) {
						await tx
							.delete(issueAttachments)
							.where(
								inArray(
									issueAttachments.id,
									toRemove.map((a) => a.id),
								),
							);
					}
				}

				const existingIssueAttachments = await tx
					.select()
					.from(issueAttachments)
					.where(
						and(
							eq(issueAttachments.issueId, id),
							isNull(issueAttachments.coReportId),
							isNull(issueAttachments.issueUpdateId),
						),
					)
					.orderBy(asc(issueAttachments.displayOrder), asc(issueAttachments.createdAt));

				const wantsNewPrimary =
					body.primaryAttachmentId !== undefined ||
					(body.primaryPhotoIndex !== undefined && uploadedMeta.length > 0);

				if (wantsNewPrimary) {
					await tx
						.update(issueAttachments)
						.set({ isPrimary: false })
						.where(
							and(
								eq(issueAttachments.issueId, id),
								isNull(issueAttachments.coReportId),
								isNull(issueAttachments.issueUpdateId),
							),
						);
				}

				const hasExistingPrimary =
					!wantsNewPrimary && existingIssueAttachments.some((a) => a.isPrimary);

				if (uploadedMeta.length > 0) {
					const startOrder = existingIssueAttachments.length;
					const newPrimaryIdx =
						body.primaryPhotoIndex !== undefined
							? Math.min(
									Math.max(0, body.primaryPhotoIndex),
									uploadedMeta.length - 1,
								)
							: !hasExistingPrimary && body.primaryAttachmentId === undefined
								? 0
								: -1;

					await tx.insert(issueAttachments).values(
						uploadedMeta.map((meta, idx) => ({
							issueId: id,
							uploaderId: authUser.id,
							storageKey: meta.storageKey,
							fileUrl: meta.fileUrl,
							originalFilename: meta.originalFilename,
							mimeType: meta.mimeType,
							fileSizeBytes: meta.byteLength,
							isPrimary: idx === newPrimaryIdx,
							displayOrder: startOrder + idx,
						})),
					);
				}

				if (body.primaryAttachmentId) {
					await tx
						.update(issueAttachments)
						.set({ isPrimary: true })
						.where(
							and(
								eq(issueAttachments.id, body.primaryAttachmentId),
								eq(issueAttachments.issueId, id),
								isNull(issueAttachments.coReportId),
								isNull(issueAttachments.issueUpdateId),
							),
						);
				}

				const [photoCountRow] = await tx
					.select({ total: count() })
					.from(issueAttachments)
					.where(eq(issueAttachments.issueId, id));

				const now = new Date();
				const updatePatch: Partial<typeof issues.$inferInsert> = {
					categoryId: nextCategoryId,
					municipalityId: nextMunicipalityId,
					wardId: nextWardId,
					title: nextTitle,
					description: nextDescription,
					status: nextStatus,
					latitude: nextLat !== null ? toFixedCoord(nextLat) : null,
					longitude: nextLng !== null ? toFixedCoord(nextLng) : null,
					locationGeog:
						nextLat !== null && nextLng !== null ? { x: nextLng, y: nextLat } : null,
					streetAddress:
						body.streetAddress !== undefined
							? body.streetAddress?.trim() ?? null
							: existing.streetAddress,
					landmark:
						body.landmark !== undefined
							? body.landmark?.trim() ?? null
							: existing.landmark,
					photosCount: photoCountRow?.total ?? 0,
					...(isPublishingDraft ? { publishedAt: now } : {}),
				};

				await tx.update(issues).set(updatePatch).where(eq(issues.id, id));

				if (isPublishingDraft) {
					await tx.insert(issueUpdates).values({
						issueId: id,
						authorId: authUser.id,
						updateType: "initial_report",
						previousStatus: "draft",
						proposedStatus: "pending",
						progressSignal: null,
						note: nextDescription,
						verificationStatus: "auto_approved",
					});
				}
			});
		} catch (error) {
			await safeDeletePublicFiles(
				uploadedMeta.map((m) => m.storageKey),
				authUser,
			);
			throw error;
		}

		if (keysToDeleteAfterCommit.length > 0) {
			await safeDeletePublicFiles(keysToDeleteAfterCommit, authUser);
		}

		return this.getIssueDetail(id, authUser);
	},

	async deleteIssue(id: string, authUser: AuthUser): Promise<DeleteResponse> {
		const [existing] = await db.select().from(issues).where(eq(issues.id, id)).limit(1);
		if (!existing) {
			throw NotFoundError(`Civic issue '${id}' not found.`);
		}

		const isOwnerDraft = existing.reporterId === authUser.id && existing.status === "draft";
		if (!isOwnerDraft && !authUser.isAdmin()) {
			throw ForbiddenError(
				"Only admins may delete published issues. Reporters can only delete their own drafts.",
			);
		}

		const attachments = await db
			.select({ storageKey: issueAttachments.storageKey })
			.from(issueAttachments)
			.where(eq(issueAttachments.issueId, id));

		await db.delete(issues).where(eq(issues.id, id));

		if (attachments.length > 0) {
			await safeDeletePublicFiles(
				attachments.map((a) => a.storageKey),
				authUser,
			);
		}

		return { success: true };
	},

	async listCoReporters(
		issueId: string,
		page?: number,
		limit?: number,
	): Promise<IssueCoReporterListResponse> {
		const [issueRow] = await db
			.select({ id: issues.id, status: issues.status })
			.from(issues)
			.where(eq(issues.id, issueId))
			.limit(1);
		if (!issueRow || issueRow.status === "draft") {
			throw NotFoundError(`Civic issue '${issueId}' not found.`);
		}

		const pag = normalizePagination(page, limit);
		const whereClause = and(
			eq(issueCoReporters.issueId, issueId),
			eq(issueCoReporters.relationType, "co_reporter_500m"),
		);

		const [rows, totalRows] = await Promise.all([
			db
				.select()
				.from(issueCoReporters)
				.where(whereClause)
				.orderBy(desc(issueCoReporters.createdAt))
				.limit(pag.limit)
				.offset(pag.offset),
			db.select({ total: count() }).from(issueCoReporters).where(whereClause),
		]);

		return {
			data: await hydrateCoReporters(rows),
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, pag.page, pag.limit),
		};
	},

	async confirmCoReport(
		issueId: string,
		body: ConfirmCoReportBody,
		authUser: AuthUser,
	): Promise<IssueCoReporterItem> {
		const [issueRow] = await db.select().from(issues).where(eq(issues.id, issueId)).limit(1);
		if (!issueRow || issueRow.status === "draft") {
			throw NotFoundError(`Civic issue '${issueId}' not found.`);
		}

		if (issueRow.reporterId === authUser.id) {
			throw BadRequestError("You cannot co-report or follow your own issue.");
		}

		const relationType = body.relationType ?? "co_reporter_500m";

		if (relationType === "co_reporter_500m") {
			if (!ACTIVE_ISSUE_STATUSES.includes(issueRow.status)) {
				throw BadRequestError(
					`Cannot submit a 500m confirmation for an issue with status '${issueRow.status}'.`,
				);
			}
			if (issueRow.latitude === null || issueRow.longitude === null) {
				throw BadRequestError("Issue does not have valid GPS coordinates for 500m verification.");
			}
		}

		let computedDistance: number | null = null;
		if (relationType === "co_reporter_500m") {
			if (body.pinLatitude !== undefined && body.pinLongitude !== undefined) {
				computedDistance = haversineDistanceMeters(
					body.pinLatitude,
					body.pinLongitude,
					toRequiredNumber(issueRow.latitude!),
					toRequiredNumber(issueRow.longitude!),
				);
			} else if (body.distanceMeters !== undefined) {
				computedDistance = body.distanceMeters;
			} else {
				throw BadRequestError(
					"pinLatitude and pinLongitude are required to confirm an issue within 500m.",
				);
			}

			if (computedDistance > 500) {
				throw BadRequestError(
					`Your pin is ${Math.round(computedDistance)}m away, exceeding the 500m duplicate verification radius.`,
				);
			}
		}

		const [existing] = await db
			.select({ id: issueCoReporters.id })
			.from(issueCoReporters)
			.where(
				and(eq(issueCoReporters.issueId, issueId), eq(issueCoReporters.userId, authUser.id)),
			)
			.limit(1);

		if (existing) {
			throw ConflictError("You have already co-reported or followed this issue.");
		}

		const files = normalizeFiles(body.photos);
		const uploadedMeta =
			files.length > 0
				? await publicImageStorage.saveAllFilesWithMeta(files, authUser, "co-reports")
				: [];

		let createdRecord: typeof issueCoReporters.$inferSelect;
		try {
			createdRecord = await db.transaction(async (tx) => {
				const [inserted] = await tx
					.insert(issueCoReporters)
					.values({
						issueId,
						userId: authUser.id,
						relationType,
						pinLatitude:
							body.pinLatitude !== undefined ? toFixedCoord(body.pinLatitude) : null,
						pinLongitude:
							body.pinLongitude !== undefined ? toFixedCoord(body.pinLongitude) : null,
						distanceMeters:
							computedDistance !== null ? toFixedMeters(computedDistance) : null,
						note: body.note?.trim() ?? null,
						notificationsEnabled: body.notificationsEnabled ?? true,
					})
					.returning();

				if (!inserted) {
					throw BadRequestError("Failed to record co-report.");
				}

				if (uploadedMeta.length > 0) {
					await tx.insert(issueAttachments).values(
						uploadedMeta.map((meta, idx) => ({
							issueId,
							coReportId: inserted.id,
							uploaderId: authUser.id,
							storageKey: meta.storageKey,
							fileUrl: meta.fileUrl,
							originalFilename: meta.originalFilename,
							mimeType: meta.mimeType,
							fileSizeBytes: meta.byteLength,
							isPrimary: false,
							displayOrder: idx,
							capturedAt: body.capturedAt ?? null,
						})),
					);
				}

				if (relationType === "co_reporter_500m" || uploadedMeta.length > 0) {
					await tx
						.update(issues)
						.set({
							...(relationType === "co_reporter_500m"
								? { coReportersCount: sql`${issues.coReportersCount} + 1` }
								: {}),
							...(uploadedMeta.length > 0
								? { photosCount: sql`${issues.photosCount} + ${uploadedMeta.length}` }
								: {}),
						})
						.where(eq(issues.id, issueId));
				}

				if (relationType === "co_reporter_500m") {
					await NotificationsService.notifyCoReporterJoined(tx, {
						issue: issueRow,
						actorId: authUser.id,
						actorName: authUser.name,
					});
				}

				return inserted;
			});
		} catch (error) {
			await safeDeletePublicFiles(
				uploadedMeta.map((m) => m.storageKey),
				authUser,
			);
			throw error;
		}

		const [hydrated] = await hydrateCoReporters([createdRecord]);
		if (!hydrated) {
			throw NotFoundError("Failed to hydrate co-reporter record.");
		}
		return hydrated;
	},

	async updateCoReportSubscription(
		issueId: string,
		body: UpdateCoReportSubscriptionBody,
		authUser: AuthUser,
	): Promise<IssueCoReporter> {
		const [updated] = await db
			.update(issueCoReporters)
			.set({ notificationsEnabled: body.notificationsEnabled })
			.where(
				and(eq(issueCoReporters.issueId, issueId), eq(issueCoReporters.userId, authUser.id)),
			)
			.returning();

		if (!updated) {
			throw NotFoundError("You are not currently co-reporting or following this issue.");
		}

		return serializeCoReporter(updated);
	},

	async removeCoReport(issueId: string, authUser: AuthUser): Promise<DeleteResponse> {
		const [existing] = await db
			.select()
			.from(issueCoReporters)
			.where(
				and(eq(issueCoReporters.issueId, issueId), eq(issueCoReporters.userId, authUser.id)),
			)
			.limit(1);

		if (!existing) {
			throw NotFoundError("You are not currently co-reporting or following this issue.");
		}

		const attachedFiles = await db
			.select({ id: issueAttachments.id, storageKey: issueAttachments.storageKey })
			.from(issueAttachments)
			.where(eq(issueAttachments.coReportId, existing.id));

		await db.transaction(async (tx) => {
			if (attachedFiles.length > 0) {
				await tx
					.delete(issueAttachments)
					.where(
						inArray(
							issueAttachments.id,
							attachedFiles.map((a) => a.id),
						),
					);
			}

			await tx.delete(issueCoReporters).where(eq(issueCoReporters.id, existing.id));

			const is500m = existing.relationType === "co_reporter_500m";
			if (is500m || attachedFiles.length > 0) {
				await tx
					.update(issues)
					.set({
						...(is500m
							? {
									coReportersCount: sql`CASE WHEN ${issues.coReportersCount} > 0 THEN ${issues.coReportersCount} - 1 ELSE 0 END`,
								}
							: {}),
						...(attachedFiles.length > 0
							? {
									photosCount: sql`CASE WHEN ${issues.photosCount} >= ${attachedFiles.length} THEN ${issues.photosCount} - ${attachedFiles.length} ELSE 0 END`,
								}
							: {}),
					})
					.where(eq(issues.id, issueId));
			}
		});

		if (attachedFiles.length > 0) {
			await safeDeletePublicFiles(
				attachedFiles.map((a) => a.storageKey),
				authUser,
			);
		}

		return { success: true };
	},

	async listMyCoReportedIssues(
		userId: string,
		query: CoReportedIssueQuery,
	): Promise<CoReportedIssueListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [eq(issueCoReporters.userId, userId), ne(issues.status, "draft")];

		if (query.relationType) {
			conditions.push(eq(issueCoReporters.relationType, query.relationType));
		}
		if (query.status) {
			conditions.push(eq(issues.status, query.status));
		}

		const whereClause = and(...conditions);

		const [rows, totalRows] = await Promise.all([
			db
				.select({
					coReport: issueCoReporters,
					issue: issues,
				})
				.from(issueCoReporters)
				.innerJoin(issues, eq(issueCoReporters.issueId, issues.id))
				.where(whereClause)
				.orderBy(desc(issueCoReporters.createdAt))
				.limit(limit)
				.offset(offset),
			db
				.select({ total: count() })
				.from(issueCoReporters)
				.innerJoin(issues, eq(issueCoReporters.issueId, issues.id))
				.where(whereClause),
		]);

		const cards = await hydrateIssueCards(
			rows.map((r) => r.issue),
			userId,
		);
		const cardMap = new Map(cards.map((c) => [c.id, c]));

		const data: CoReportedIssueItem[] = rows.map((row) => {
			const issueCard = cardMap.get(row.issue.id);
			if (!issueCard) {
				throw NotFoundError(`Issue '${row.issue.id}' could not be hydrated.`);
			}
			return {
				coReport: serializeCoReporter(row.coReport),
				issue: issueCard,
			};
		});

		return {
			data,
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},

	async listIssueUpdates(
		issueId: string,
		page?: number,
		limit?: number,
	): Promise<IssueUpdateListResponse> {
		const [issueRow] = await db
			.select({ id: issues.id, status: issues.status })
			.from(issues)
			.where(eq(issues.id, issueId))
			.limit(1);

		if (!issueRow || issueRow.status === "draft") {
			throw NotFoundError(`Civic issue '${issueId}' not found.`);
		}

		const pag = normalizePagination(page, limit);
		const whereClause = and(
			eq(issueUpdates.issueId, issueId),
			inArray(issueUpdates.verificationStatus, ["auto_approved", "approved", "pending"]),
		);

		const [rows, totalRows] = await Promise.all([
			db
				.select()
				.from(issueUpdates)
				.where(whereClause)
				.orderBy(asc(issueUpdates.createdAt))
				.limit(pag.limit)
				.offset(pag.offset),
			db.select({ total: count() }).from(issueUpdates).where(whereClause),
		]);

		return {
			data: await hydrateIssueUpdates(rows),
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, pag.page, pag.limit),
		};
	},

	async createIssueUpdate(
		issueId: string,
		body: CreateIssueUpdateBody,
		authUser: AuthUser,
	): Promise<IssueUpdateTimelineItem> {
		const [issueRow] = await db.select().from(issues).where(eq(issues.id, issueId)).limit(1);
		if (!issueRow || issueRow.status === "draft") {
			throw NotFoundError(`Civic issue '${issueId}' not found.`);
		}

		const isOriginalReporter = issueRow.reporterId === authUser.id;

		if (body.proposedStatus === "draft") {
			throw BadRequestError("Cannot propose 'draft' status in a progress update.");
		}

		if (
			isOriginalReporter &&
			(body.proposedStatus === "acknowledged" || body.proposedStatus === "rejected")
		) {
			throw ForbiddenError(
				"Only municipal officers or admins can set an issue to 'acknowledged' or 'rejected'.",
			);
		}

		const targetStatus =
			body.proposedStatus ??
			deriveStatusFromSignal(body.progressSignal, issueRow.status, isOriginalReporter);

		const files = normalizeFiles(body.photos);
		const uploadedMeta =
			files.length > 0
				? await publicImageStorage.saveAllFilesWithMeta(files, authUser, "updates")
				: [];

		const now = new Date();
		let createdUpdate: typeof issueUpdates.$inferSelect;

		try {
			createdUpdate = await db.transaction(async (tx) => {
				const updateType = isOriginalReporter ? "reporter_progress" : "community_request";
				const verificationStatus = isOriginalReporter ? "auto_approved" : "pending";

				const [inserted] = await tx
					.insert(issueUpdates)
					.values({
						issueId,
						authorId: authUser.id,
						updateType,
						previousStatus: issueRow.status,
						proposedStatus: targetStatus,
						progressSignal: body.progressSignal,
						note: body.note?.trim() ?? null,
						verificationStatus,
					})
					.returning();

				if (!inserted) {
					throw BadRequestError("Failed to create issue update.");
				}

				if (uploadedMeta.length > 0) {
					await tx.insert(issueAttachments).values(
						uploadedMeta.map((meta, idx) => ({
							issueId,
							issueUpdateId: inserted.id,
							uploaderId: authUser.id,
							storageKey: meta.storageKey,
							fileUrl: meta.fileUrl,
							originalFilename: meta.originalFilename,
							mimeType: meta.mimeType,
							fileSizeBytes: meta.byteLength,
							isPrimary: false,
							displayOrder: idx,
							capturedAt: body.capturedAt ?? null,
						})),
					);
				}

				if (isOriginalReporter) {
					const statusChanged = targetStatus !== null && targetStatus !== issueRow.status;
					const issuePatch: Partial<typeof issues.$inferInsert> = {
						...(statusChanged
							? applyStatusMilestones(targetStatus, issueRow, now)
							: {}),
						...(uploadedMeta.length > 0
							? { photosCount: sql`${issues.photosCount} + ${uploadedMeta.length}` as unknown as number }
							: {}),
					};

					if (Object.keys(issuePatch).length > 0) {
						await tx.update(issues).set(issuePatch).where(eq(issues.id, issueId));
					}

					if (statusChanged) {
						await NotificationsService.notifyIssueStatusChanged(tx, {
							issue: issueRow,
							issueUpdateId: inserted.id,
							actorId: authUser.id,
							newStatus: targetStatus,
							detailBody: body.note?.trim() ?? null,
						});
					}
				} else {
					await tx
						.update(issues)
						.set({
							pendingRequestsCount: sql`${issues.pendingRequestsCount} + 1`,
							...(uploadedMeta.length > 0
								? {
										photosCount: sql`${issues.photosCount} + ${uploadedMeta.length}`,
									}
								: {}),
						})
						.where(eq(issues.id, issueId));

					await NotificationsService.notifyUpdateRequestSubmitted(tx, {
						issue: issueRow,
						issueUpdateId: inserted.id,
						actorId: authUser.id,
						note: body.note?.trim() ?? null,
					});
				}

				return inserted;
			});
		} catch (error) {
			await safeDeletePublicFiles(
				uploadedMeta.map((m) => m.storageKey),
				authUser,
			);
			throw error;
		}

		const [hydrated] = await hydrateIssueUpdates([createdUpdate]);
		if (!hydrated) {
			throw NotFoundError("Failed to hydrate created issue update.");
		}
		return hydrated;
	},

	async officerStatusOverride(
		issueId: string,
		body: OfficerStatusOverrideBody,
		authUser: AuthUser,
	): Promise<IssueDetail> {
		if (body.proposedStatus === "draft") {
			throw BadRequestError("Cannot override an issue to 'draft' status.");
		}

		const [issueRow] = await db.select().from(issues).where(eq(issues.id, issueId)).limit(1);
		if (!issueRow || issueRow.status === "draft") {
			throw NotFoundError(`Civic issue '${issueId}' not found.`);
		}

		const files = normalizeFiles(body.photos);
		const { departmentLabel } = await JurisdictionsService.assertOfficerCoversIssue(
			authUser,
			issueRow,
			{ requireDirectOverride: files.length === 0 },
		);

		let fallbackDeskName: string | null = departmentLabel;
		if (!fallbackDeskName && issueRow.wardId) {
			const [wardRow] = await db
				.select({ officeDeskName: wards.officeDeskName })
				.from(wards)
				.where(eq(wards.id, issueRow.wardId))
				.limit(1);
			fallbackDeskName = wardRow?.officeDeskName ?? null;
		}

		const uploadedMeta =
			files.length > 0
				? await publicImageStorage.saveAllFilesWithMeta(files, authUser, "overrides")
				: [];

		const now = new Date();
		try {
			await db.transaction(async (tx) => {
				const [inserted] = await tx
					.insert(issueUpdates)
					.values({
						issueId,
						authorId: authUser.id,
						updateType: "officer_override",
						previousStatus: issueRow.status,
						proposedStatus: body.proposedStatus,
						progressSignal: null,
						note: body.note?.trim() ?? null,
						actingDepartment: body.actingDepartment?.trim() ?? fallbackDeskName,
						verificationStatus: "auto_approved",
						municipalNote: body.municipalNote?.trim() ?? null,
					})
					.returning();

				if (!inserted) {
					throw BadRequestError("Failed to record status override.");
				}

				if (uploadedMeta.length > 0) {
					await tx.insert(issueAttachments).values(
						uploadedMeta.map((meta, idx) => ({
							issueId,
							issueUpdateId: inserted.id,
							uploaderId: authUser.id,
							storageKey: meta.storageKey,
							fileUrl: meta.fileUrl,
							originalFilename: meta.originalFilename,
							mimeType: meta.mimeType,
							fileSizeBytes: meta.byteLength,
							isPrimary: false,
							displayOrder: idx,
						})),
					);
				}

				const milestonePatch = applyStatusMilestones(body.proposedStatus, issueRow, now);
				await tx
					.update(issues)
					.set({
						...milestonePatch,
						...(uploadedMeta.length > 0
							? {
									photosCount: sql`${issues.photosCount} + ${uploadedMeta.length}` as unknown as number,
								}
							: {}),
					})
					.where(eq(issues.id, issueId));

				await NotificationsService.notifyIssueStatusChanged(tx, {
					issue: issueRow,
					issueUpdateId: inserted.id,
					actorId: authUser.id,
					newStatus: body.proposedStatus,
					detailBody: body.municipalNote?.trim() ?? body.note?.trim() ?? null,
				});
			});
		} catch (error) {
			await safeDeletePublicFiles(
				uploadedMeta.map((m) => m.storageKey),
				authUser,
			);
			throw error;
		}

		return this.getIssueDetail(issueId, authUser);
	},

	async listMyUpdateRequests(
		userId: string,
		query: MyUpdateRequestsQuery,
	): Promise<ModerationQueueListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [
			eq(issueUpdates.authorId, userId),
			ne(issueUpdates.updateType, "initial_report"),
		];
		if (query.verificationStatus) {
			conditions.push(eq(issueUpdates.verificationStatus, query.verificationStatus));
		}

		const whereClause = and(...conditions);

		const [rows, totalRows] = await Promise.all([
			db
				.select({
					update: issueUpdates,
					issue: issues,
				})
				.from(issueUpdates)
				.innerJoin(issues, eq(issueUpdates.issueId, issues.id))
				.where(whereClause)
				.orderBy(desc(issueUpdates.createdAt))
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(issueUpdates).where(whereClause),
		]);

		const hydratedUpdates = await hydrateIssueUpdates(rows.map((r) => r.update));
		const updateMap = new Map(hydratedUpdates.map((u) => [u.id, u]));

		const data: ModerationQueueItem[] = rows.map((row) => {
			const upd = updateMap.get(row.update.id);
			if (!upd) throw NotFoundError(`Update '${row.update.id}' could not be hydrated.`);
			return {
				...upd,
				issue: {
					id: row.issue.id,
					ticketCode: row.issue.ticketCode,
					title: row.issue.title,
					status: row.issue.status,
					municipalityId: row.issue.municipalityId,
					wardId: row.issue.wardId ?? null,
					categoryId: row.issue.categoryId,
					coReportersCount: row.issue.coReportersCount,
					pendingRequestsCount: row.issue.pendingRequestsCount,
					likesCount: row.issue.likesCount,
					commentsCount: row.issue.commentsCount,
				},
			};
		});

		return {
			data,
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},
};
