import { db } from "@database/db";
import { issues, issueUpdates, user, wards } from "@database/tables";
import type {
    CommandTelemetryQuery,
    CommandTelemetryResponse,
    IssueUpdateTimelineItem,
    ModerationQueueItem,
    ModerationQueueListResponse,
    ModerationQueueQuery,
    ReviewIssueUpdateBody,
} from "@database/typebox_types/issue_model";
import { BadRequestError, ConflictError, NotFoundError } from "@error";
import { cleanIlike } from "@orm/core";
import { type SQL, and, asc, count, desc, eq, gte, inArray, ne, or, sql } from "drizzle-orm";

import type { AuthUser } from "@/auth/user_class";
import { applyStatusMilestones, hydrateIssueUpdates } from "@/features/issues/service";
import { NotificationsService } from "@/features/notifications/service";
import { buildPaginationMeta, normalizePagination } from "@/features/shared/query_utils";
import { JurisdictionsService } from "@/features/users/service";

async function buildJurisdictionScopeCondition(
	authUser: AuthUser,
): Promise<{ empty: boolean; condition?: SQL }> {
	if (authUser.isAdmin()) {
		return { empty: false };
	}

	const jurisdictions = await JurisdictionsService.getActiveJurisdictionsForUser(authUser.id);
	if (jurisdictions.length === 0) {
		return { empty: true };
	}

	const scopeBranches = jurisdictions.map((j) => {
		const parts: SQL[] = [eq(issues.municipalityId, j.municipalityId)];
		if (j.wardId) parts.push(eq(issues.wardId, j.wardId));
		if (j.categoryId) parts.push(eq(issues.categoryId, j.categoryId));
		return and(...parts)!;
	});

	return {
		empty: false,
		condition: scopeBranches.length === 1 ? scopeBranches[0] : or(...scopeBranches),
	};
}

export const ModerationService = {
	async getTelemetry(
		query: CommandTelemetryQuery,
		authUser: AuthUser,
	): Promise<CommandTelemetryResponse> {
		const scope = await buildJurisdictionScopeCondition(authUser);
		if (scope.empty) {
			return {
				totalActiveIssues: 0,
				byStatus: {
					pending: 0,
					acknowledged: 0,
					in_progress: 0,
					resolved: 0,
					rejected: 0,
				},
				awaitingVerificationCount: 0,
				issuesWithPendingRequestsCount: 0,
				resolvedThisMonthCount: 0,
				totalCitizensInvolved: 0,
			};
		}

		const issueConditions: SQL[] = [ne(issues.status, "draft")];
		if (scope.condition) issueConditions.push(scope.condition);
		if (query.municipalityId) issueConditions.push(eq(issues.municipalityId, query.municipalityId));
		if (query.wardId) issueConditions.push(eq(issues.wardId, query.wardId));
		if (query.categoryId) issueConditions.push(eq(issues.categoryId, query.categoryId));

		const whereIssues = and(...issueConditions);
		const now = new Date();
		const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

		const [
			statusGroups,
			pendingUpdateRows,
			issuesWithPendingRows,
			resolvedMonthRows,
			citizensRows,
		] = await Promise.all([
			db
				.select({
					status: issues.status,
					total: count(),
				})
				.from(issues)
				.where(whereIssues)
				.groupBy(issues.status),
			db
				.select({ total: count() })
				.from(issueUpdates)
				.innerJoin(issues, eq(issueUpdates.issueId, issues.id))
				.where(and(whereIssues, eq(issueUpdates.verificationStatus, "pending"))),
			db
				.select({ total: count() })
				.from(issues)
				.where(
					and(
						whereIssues,
						inArray(issues.status, ["pending", "acknowledged", "in_progress"]),
						sql`${issues.pendingRequestsCount} > 0`,
					),
				),
			db
				.select({ total: count() })
				.from(issues)
				.where(
					and(
						whereIssues,
						eq(issues.status, "resolved"),
						gte(issues.resolvedAt, monthStart),
					),
				),
			db
				.select({
					totalCitizens: sql<number>`COALESCE(SUM(1 + ${issues.coReportersCount}), 0)`,
				})
				.from(issues)
				.where(and(whereIssues, ne(issues.status, "rejected"))),
		]);

		const byStatus = {
			pending: 0,
			acknowledged: 0,
			in_progress: 0,
			resolved: 0,
			rejected: 0,
		};

		for (const row of statusGroups) {
			if (row.status in byStatus) {
				byStatus[row.status as keyof typeof byStatus] = Number(row.total);
			}
		}

		return {
			totalActiveIssues: byStatus.pending + byStatus.acknowledged + byStatus.in_progress,
			byStatus,
			awaitingVerificationCount: Number(pendingUpdateRows[0]?.total ?? 0),
			issuesWithPendingRequestsCount: Number(issuesWithPendingRows[0]?.total ?? 0),
			resolvedThisMonthCount: Number(resolvedMonthRows[0]?.total ?? 0),
			totalCitizensInvolved: Number(citizensRows[0]?.totalCitizens ?? 0),
		};
	},

	async listQueue(
		query: ModerationQueueQuery,
		authUser: AuthUser,
	): Promise<ModerationQueueListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const scope = await buildJurisdictionScopeCondition(authUser);

		if (scope.empty) {
			return { data: [], meta: buildPaginationMeta(0, page, limit) };
		}

		const conditions: SQL[] = [
			ne(issues.status, "draft"),
			ne(issueUpdates.updateType, "initial_report"),
		];
		if (scope.condition) conditions.push(scope.condition);
		if (query.verificationStatus) {
			conditions.push(eq(issueUpdates.verificationStatus, query.verificationStatus));
		}
		if (query.municipalityId) conditions.push(eq(issues.municipalityId, query.municipalityId));
		if (query.wardId) conditions.push(eq(issues.wardId, query.wardId));
		if (query.categoryId) conditions.push(eq(issues.categoryId, query.categoryId));
		if (query.issueId) conditions.push(eq(issueUpdates.issueId, query.issueId));
		if (query.authorId) conditions.push(eq(issueUpdates.authorId, query.authorId));

		if (query.searchQuery?.trim()) {
			const q = query.searchQuery.trim();
			const searchOr = or(
				cleanIlike(issues.ticketCode, q),
				cleanIlike(issues.title, q),
				cleanIlike(user.name, q),
			);
			if (searchOr) conditions.push(searchOr);
		}

		const whereClause = and(...conditions);

		let orderByExprs;
		switch (query.sortBy) {
			case "oldest_pending":
				orderByExprs = [asc(issueUpdates.createdAt)];
				break;
			case "newest":
				orderByExprs = [desc(issueUpdates.createdAt)];
				break;
			case "most_co_reporters":
				orderByExprs = [desc(issues.coReportersCount), asc(issueUpdates.createdAt)];
				break;
			case "most_update_requests":
				orderByExprs = [desc(issues.pendingRequestsCount), asc(issueUpdates.createdAt)];
				break;
			case "community_impact":
			default:
				orderByExprs = [
					desc(issues.coReportersCount),
					desc(issues.pendingRequestsCount),
					desc(issues.likesCount),
					asc(issueUpdates.createdAt),
				];
				break;
		}

		const [rows, totalRows] = await Promise.all([
			db
				.select({
					update: issueUpdates,
					issue: issues,
				})
				.from(issueUpdates)
				.innerJoin(issues, eq(issueUpdates.issueId, issues.id))
				.innerJoin(user, eq(issueUpdates.authorId, user.id))
				.where(whereClause)
				.orderBy(...orderByExprs)
				.limit(limit)
				.offset(offset),
			db
				.select({ total: count() })
				.from(issueUpdates)
				.innerJoin(issues, eq(issueUpdates.issueId, issues.id))
				.innerJoin(user, eq(issueUpdates.authorId, user.id))
				.where(whereClause),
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

	async reviewUpdate(
		updateId: string,
		body: ReviewIssueUpdateBody,
		authUser: AuthUser,
	): Promise<IssueUpdateTimelineItem> {
		const [row] = await db
			.select({
				update: issueUpdates,
				issue: issues,
			})
			.from(issueUpdates)
			.innerJoin(issues, eq(issueUpdates.issueId, issues.id))
			.where(eq(issueUpdates.id, updateId))
			.limit(1);

		if (!row) {
			throw NotFoundError(`Issue update '${updateId}' not found.`);
		}

		if (row.update.verificationStatus !== "pending") {
			throw ConflictError(
				`Issue update '${updateId}' has already been processed (status: ${row.update.verificationStatus}).`,
			);
		}

		const { departmentLabel } = await JurisdictionsService.assertOfficerCoversIssue(
			authUser,
			row.issue,
		);

		if (body.decision === "rejected" && !body.rejectionReason) {
			throw BadRequestError("A structured rejectionReason is required when rejecting an update request.");
		}

		const appliedStatus =
			body.decision === "approved"
				? (body.appliedStatus ?? row.update.proposedStatus ?? null)
				: null;

		if (appliedStatus === "draft") {
			throw BadRequestError("Cannot apply 'draft' status when approving an update.");
		}

		let resolvedDept = body.actingDepartment?.trim() ?? departmentLabel;
		if (!resolvedDept && row.issue.wardId) {
			const [wardRow] = await db
				.select({ officeDeskName: wards.officeDeskName })
				.from(wards)
				.where(eq(wards.id, row.issue.wardId))
				.limit(1);
			resolvedDept = wardRow?.officeDeskName ?? null;
		}

		const now = new Date();
		const updatedRow = await db.transaction(async (tx) => {
			const [updated] = await tx
				.update(issueUpdates)
				.set({
					verificationStatus: body.decision,
					reviewedById: authUser.id,
					reviewedAt: now,
					rejectionReason: body.decision === "rejected" ? body.rejectionReason : null,
					actingDepartment: resolvedDept,
					municipalNote: body.municipalNote?.trim() ?? null,
					...(body.decision === "approved" && appliedStatus
						? { proposedStatus: appliedStatus }
						: {}),
				})
				.where(eq(issueUpdates.id, updateId))
				.returning();

			if (!updated) {
				throw NotFoundError(`Issue update '${updateId}' could not be updated.`);
			}

			const statusChanged =
				body.decision === "approved" &&
				appliedStatus !== null &&
				appliedStatus !== row.issue.status;

			await tx
				.update(issues)
				.set({
					pendingRequestsCount: sql`CASE WHEN ${issues.pendingRequestsCount} > 0 THEN ${issues.pendingRequestsCount} - 1 ELSE 0 END`,
					...(statusChanged
						? applyStatusMilestones(appliedStatus, row.issue, now)
						: {}),
				})
				.where(eq(issues.id, row.issue.id));

			await NotificationsService.notifyUpdateRequestReviewed(tx, {
				issue: row.issue,
				issueUpdateId: updated.id,
				authorId: row.update.authorId,
				reviewerId: authUser.id,
				decision: body.decision,
				municipalNote: body.municipalNote?.trim() ?? null,
			});

			if (statusChanged) {
				await NotificationsService.notifyIssueStatusChanged(tx, {
					issue: row.issue,
					issueUpdateId: updated.id,
					actorId: authUser.id,
					newStatus: appliedStatus,
					detailBody: body.municipalNote?.trim() ?? row.update.note ?? null,
				});
			}

			return updated;
		});

		const [hydrated] = await hydrateIssueUpdates([updatedRow]);
		if (!hydrated) {
			throw NotFoundError("Failed to hydrate reviewed update.");
		}
		return hydrated;
	},
};
