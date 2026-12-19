import { db } from "@database/db";
import {
    issueCategories,
    municipalities,
    officerJurisdictions,
    user,
    userProfiles,
    wards,
} from "@database/tables";
import type { UserRole } from "@database/typebox_types/enums";
import type {
    AdminUpdateUserBody,
    AdminUserListQuery,
    AdminUserListResponse,
    CreateOfficerJurisdictionBody,
    FullUserProfile,
    OfficerJurisdictionDetail,
    OfficerJurisdictionListResponse,
    OfficerJurisdictionQuery,
    UpdateOfficerJurisdictionBody,
    UpdateUserProfileBody,
    UserProfile,
} from "@database/typebox_types/user_model";
import type { DeleteResponse } from "@database/typebox_types/utility_types";
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from "@error";
import { cleanIlike } from "@orm/core";
import { and, count, desc, eq, inArray, isNull, ne, or } from "drizzle-orm";

import type { AuthUser } from "@/auth/user_class";
import { isOfficialStaffRole } from "@/auth/user_class";
import { serializeCategorySummary } from "@/features/categories/service";
import {
    serializeMunicipalitySummary,
    serializeWardSummary,
} from "@/features/locations/service";
import { buildPaginationMeta, mapAuthor, normalizePagination } from "@/features/shared/query_utils";

function serializeUserProfile(row: typeof userProfiles.$inferSelect): UserProfile {
	return {
		userId: row.userId,
		phoneE164: row.phoneE164 ?? null,
		officialTitle: row.officialTitle ?? null,
		homeMunicipalityId: row.homeMunicipalityId ?? null,
		homeWardId: row.homeWardId ?? null,
		themePreference: row.themePreference,
		isActive: Boolean(row.isActive),
		lastLoginAt: row.lastLoginAt ?? null,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
	};
}

async function hydrateJurisdictions(
	rows: (typeof officerJurisdictions.$inferSelect)[],
): Promise<OfficerJurisdictionDetail[]> {
	if (rows.length === 0) return [];

	const muniIds = Array.from(new Set(rows.map((r) => r.municipalityId)));
	const wardIds = Array.from(
		new Set(rows.map((r) => r.wardId).filter((id): id is string => Boolean(id))),
	);
	const catIds = Array.from(
		new Set(rows.map((r) => r.categoryId).filter((id): id is string => Boolean(id))),
	);
	const userIds = Array.from(
		new Set(
			rows
				.flatMap((r) => [r.userId, r.assignedById])
				.filter((id): id is string => Boolean(id)),
		),
	);

	const [muniRows, wardRows, catRows, userRows, profileRows] = await Promise.all([
		db.select().from(municipalities).where(inArray(municipalities.id, muniIds)),
		wardIds.length > 0
			? db.select().from(wards).where(inArray(wards.id, wardIds))
			: Promise.resolve([]),
		catIds.length > 0
			? db.select().from(issueCategories).where(inArray(issueCategories.id, catIds))
			: Promise.resolve([]),
		userIds.length > 0
			? db.select().from(user).where(inArray(user.id, userIds))
			: Promise.resolve([]),
		userIds.length > 0
			? db.select().from(userProfiles).where(inArray(userProfiles.userId, userIds))
			: Promise.resolve([]),
	]);

	const muniMap = new Map(muniRows.map((m) => [m.id, serializeMunicipalitySummary(m)]));
	const wardMap = new Map(wardRows.map((w) => [w.id, serializeWardSummary(w)]));
	const catMap = new Map(catRows.map((c) => [c.id, serializeCategorySummary(c)]));
	const profileMap = new Map(profileRows.map((p) => [p.userId, p]));
	const authorMap = new Map(userRows.map((u) => [u.id, mapAuthor(u, profileMap.get(u.id))]));

	return rows.map((row) => {
		const municipality = muniMap.get(row.municipalityId);
		if (!municipality) {
			throw NotFoundError(`Municipality '${row.municipalityId}' not found for jurisdiction.`);
		}
		return {
			id: row.id,
			userId: row.userId,
			municipalityId: row.municipalityId,
			wardId: row.wardId ?? null,
			categoryId: row.categoryId ?? null,
			departmentLabel: row.departmentLabel ?? null,
			canDirectOverride: Boolean(row.canDirectOverride),
			assignedById: row.assignedById ?? null,
			isActive: Boolean(row.isActive),
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
			municipality,
			ward: row.wardId ? (wardMap.get(row.wardId) ?? null) : null,
			category: row.categoryId ? (catMap.get(row.categoryId) ?? null) : null,
			officer: authorMap.get(row.userId),
			assignedBy: row.assignedById ? (authorMap.get(row.assignedById) ?? null) : null,
		};
	});
}

async function ensureProfileRow(userId: string): Promise<typeof userProfiles.$inferSelect> {
	const [existing] = await db
		.select()
		.from(userProfiles)
		.where(eq(userProfiles.userId, userId))
		.limit(1);

	if (existing) return existing;

	await db
		.insert(userProfiles)
		.values({
			userId,
			themePreference: "system",
			isActive: true,
		})
		.onConflictDoNothing();

	const [created] = await db
		.select()
		.from(userProfiles)
		.where(eq(userProfiles.userId, userId))
		.limit(1);

	if (!created) {
		throw NotFoundError(`User profile for '${userId}' could not be initialized.`);
	}
	return created;
}

export const UsersService = {
	async getFullUserProfile(userId: string): Promise<FullUserProfile> {
		const [userRow] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
		if (!userRow) {
			throw NotFoundError(`User '${userId}' not found.`, {
				operation: "getFullUserProfile",
				meta: { userId },
			});
		}

		const profileRow = await ensureProfileRow(userId);

		const [homeMuniRows, homeWardRows, jurisdictionRows] = await Promise.all([
			profileRow.homeMunicipalityId
				? db
						.select()
						.from(municipalities)
						.where(eq(municipalities.id, profileRow.homeMunicipalityId))
						.limit(1)
				: Promise.resolve([]),
			profileRow.homeWardId
				? db.select().from(wards).where(eq(wards.id, profileRow.homeWardId)).limit(1)
				: Promise.resolve([]),
			isOfficialStaffRole(userRow.role)
				? db
						.select()
						.from(officerJurisdictions)
						.where(
							and(
								eq(officerJurisdictions.userId, userId),
								eq(officerJurisdictions.isActive, true),
							),
						)
				: Promise.resolve([]),
		]);

		const jurisdictions =
			jurisdictionRows.length > 0 ? await hydrateJurisdictions(jurisdictionRows) : undefined;

		return {
			id: userRow.id,
			name: userRow.name,
			email: userRow.email,
			emailVerified: Boolean(userRow.emailVerified),
			image: userRow.image ?? null,
			role: userRow.role as UserRole,
			profile: serializeUserProfile(profileRow),
			homeMunicipality: homeMuniRows[0]
				? serializeMunicipalitySummary(homeMuniRows[0])
				: null,
			homeWard: homeWardRows[0] ? serializeWardSummary(homeWardRows[0]) : null,
			...(jurisdictions !== undefined ? { jurisdictions } : {}),
			createdAt: userRow.createdAt,
			updatedAt: userRow.updatedAt,
		};
	},

	async updateMyProfile(userId: string, body: UpdateUserProfileBody): Promise<FullUserProfile> {
		const currentProfile = await ensureProfileRow(userId);

		if (body.phoneE164 !== undefined && body.phoneE164 !== null) {
			const [phoneTaken] = await db
				.select({ userId: userProfiles.userId })
				.from(userProfiles)
				.where(
					and(
						eq(userProfiles.phoneE164, body.phoneE164),
						ne(userProfiles.userId, userId),
					),
				)
				.limit(1);
			if (phoneTaken) {
				throw ConflictError("This phone number is already linked to another account.", {
					operation: "updateMyProfile",
					meta: { userId },
				});
			}
		}

		const nextMunicipalityId =
			body.homeMunicipalityId !== undefined
				? body.homeMunicipalityId
				: currentProfile.homeMunicipalityId;
		let nextWardId =
			body.homeWardId !== undefined ? body.homeWardId : currentProfile.homeWardId;

		if (body.homeMunicipalityId !== undefined && body.homeMunicipalityId !== null) {
			const [muni] = await db
				.select({ id: municipalities.id })
				.from(municipalities)
				.where(eq(municipalities.id, body.homeMunicipalityId))
				.limit(1);
			if (!muni) {
				throw NotFoundError(`Municipality '${body.homeMunicipalityId}' not found.`);
			}
			// Clear old homeWard if municipality changed and homeWardId wasn't explicitly updated
			if (
				body.homeMunicipalityId !== currentProfile.homeMunicipalityId &&
				body.homeWardId === undefined
			) {
				nextWardId = null;
			}
		}

		if (body.homeMunicipalityId === null && body.homeWardId === undefined) {
			nextWardId = null;
		}

		if (nextWardId !== null) {
			const [ward] = await db
				.select({ id: wards.id, municipalityId: wards.municipalityId })
				.from(wards)
				.where(eq(wards.id, nextWardId))
				.limit(1);
			if (!ward) {
				throw NotFoundError(`Ward '${nextWardId}' not found.`);
			}
			if (nextMunicipalityId && ward.municipalityId !== nextMunicipalityId) {
				throw BadRequestError(
					"Selected home ward does not belong to the selected home municipality.",
				);
			}
		}

		const updateValues: Partial<typeof userProfiles.$inferInsert> = {};
		if (body.phoneE164 !== undefined) updateValues.phoneE164 = body.phoneE164;
		if (body.officialTitle !== undefined) updateValues.officialTitle = body.officialTitle;
		if (body.homeMunicipalityId !== undefined)
			updateValues.homeMunicipalityId = nextMunicipalityId;
		if (body.homeWardId !== undefined || nextWardId !== currentProfile.homeWardId) {
			updateValues.homeWardId = nextWardId;
		}
		if (body.themePreference !== undefined) updateValues.themePreference = body.themePreference;

		if (Object.keys(updateValues).length > 0) {
			await db
				.update(userProfiles)
				.set(updateValues)
				.where(eq(userProfiles.userId, userId));
		}

		return this.getFullUserProfile(userId);
	},

	async adminListUsers(query: AdminUserListQuery): Promise<AdminUserListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [];

		if (query.role) {
			conditions.push(eq(user.role, query.role));
		}
		if (query.isActive !== undefined) {
			conditions.push(eq(userProfiles.isActive, query.isActive));
		}
		if (query.searchQuery?.trim()) {
			const nameCond = cleanIlike(user.name, query.searchQuery);
			const emailCond = cleanIlike(user.email, query.searchQuery);
			const searchOr = or(nameCond, emailCond);
			if (searchOr) conditions.push(searchOr);
		}

		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		const [rows, totalRows] = await Promise.all([
			db
				.select({ id: user.id })
				.from(user)
				.leftJoin(userProfiles, eq(user.id, userProfiles.userId))
				.where(whereClause)
				.orderBy(desc(user.createdAt))
				.limit(limit)
				.offset(offset),
			db
				.select({ total: count() })
				.from(user)
				.leftJoin(userProfiles, eq(user.id, userProfiles.userId))
				.where(whereClause),
		]);

		const profiles = await Promise.all(rows.map((r) => this.getFullUserProfile(r.id)));

		return {
			data: profiles,
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},

	async adminUpdateUser(
		targetUserId: string,
		body: AdminUpdateUserBody,
	): Promise<FullUserProfile> {
		const [existingUser] = await db
			.select()
			.from(user)
			.where(eq(user.id, targetUserId))
			.limit(1);

		if (!existingUser) {
			throw NotFoundError(`User '${targetUserId}' not found.`, {
				operation: "adminUpdateUser",
				meta: { targetUserId },
			});
		}

		await ensureProfileRow(targetUserId);

		await db.transaction(async (tx) => {
			const userUpdates: Partial<typeof user.$inferInsert> = {};
			if (body.role !== undefined) userUpdates.role = body.role;
			if (body.isActive !== undefined) userUpdates.banned = !body.isActive;

			if (Object.keys(userUpdates).length > 0) {
				await tx.update(user).set(userUpdates).where(eq(user.id, targetUserId));
			}

			const profileUpdates: Partial<typeof userProfiles.$inferInsert> = {};
			if (body.officialTitle !== undefined)
				profileUpdates.officialTitle = body.officialTitle;
			if (body.isActive !== undefined) profileUpdates.isActive = body.isActive;

			if (Object.keys(profileUpdates).length > 0) {
				await tx
					.update(userProfiles)
					.set(profileUpdates)
					.where(eq(userProfiles.userId, targetUserId));
			}
		});

		return this.getFullUserProfile(targetUserId);
	},
};

export const JurisdictionsService = {
	async listJurisdictions(
		query: OfficerJurisdictionQuery,
	): Promise<OfficerJurisdictionListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [];

		if (query.userId) conditions.push(eq(officerJurisdictions.userId, query.userId));
		if (query.municipalityId)
			conditions.push(eq(officerJurisdictions.municipalityId, query.municipalityId));
		if (query.wardId) conditions.push(eq(officerJurisdictions.wardId, query.wardId));
		if (query.categoryId)
			conditions.push(eq(officerJurisdictions.categoryId, query.categoryId));
		if (query.isActive !== undefined)
			conditions.push(eq(officerJurisdictions.isActive, query.isActive));

		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		const [rows, totalRows] = await Promise.all([
			db
				.select()
				.from(officerJurisdictions)
				.where(whereClause)
				.orderBy(desc(officerJurisdictions.createdAt))
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(officerJurisdictions).where(whereClause),
		]);

		return {
			data: await hydrateJurisdictions(rows),
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},

	async listMyJurisdictions(userId: string): Promise<OfficerJurisdictionListResponse> {
		const rows = await db
			.select()
			.from(officerJurisdictions)
			.where(
				and(
					eq(officerJurisdictions.userId, userId),
					eq(officerJurisdictions.isActive, true),
				),
			)
			.orderBy(desc(officerJurisdictions.createdAt));

		return {
			data: await hydrateJurisdictions(rows),
			meta: buildPaginationMeta(rows.length, 1, Math.max(20, rows.length)),
		};
	},

	async createJurisdiction(
		body: CreateOfficerJurisdictionBody,
		adminUser: AuthUser,
	): Promise<OfficerJurisdictionDetail> {
		const [targetUser] = await db
			.select()
			.from(user)
			.where(eq(user.id, body.userId))
			.limit(1);
		if (!targetUser) {
			throw NotFoundError(`User '${body.userId}' not found.`);
		}
		if (!isOfficialStaffRole(targetUser.role)) {
			throw BadRequestError(
				"Officer jurisdictions can only be assigned to social_worker, municipal_officer, or admin users.",
			);
		}

		const [muni] = await db
			.select({ id: municipalities.id })
			.from(municipalities)
			.where(eq(municipalities.id, body.municipalityId))
			.limit(1);
		if (!muni) {
			throw NotFoundError(`Municipality '${body.municipalityId}' not found.`);
		}

		const wardId = body.wardId ?? null;
		if (wardId) {
			const [ward] = await db
				.select({ id: wards.id, municipalityId: wards.municipalityId })
				.from(wards)
				.where(eq(wards.id, wardId))
				.limit(1);
			if (!ward) {
				throw NotFoundError(`Ward '${wardId}' not found.`);
			}
			if (ward.municipalityId !== body.municipalityId) {
				throw BadRequestError("Ward does not belong to the specified municipality.");
			}
		}

		const categoryId = body.categoryId ?? null;
		if (categoryId) {
			const [cat] = await db
				.select({ id: issueCategories.id })
				.from(issueCategories)
				.where(eq(issueCategories.id, categoryId))
				.limit(1);
			if (!cat) {
				throw NotFoundError(`Issue category '${categoryId}' not found.`);
			}
		}

		// Enforce exact scope uniqueness (works consistently across PG and SQLite)
		const [duplicate] = await db
			.select({ id: officerJurisdictions.id })
			.from(officerJurisdictions)
			.where(
				and(
					eq(officerJurisdictions.userId, body.userId),
					eq(officerJurisdictions.municipalityId, body.municipalityId),
					wardId ? eq(officerJurisdictions.wardId, wardId) : isNull(officerJurisdictions.wardId),
					categoryId
						? eq(officerJurisdictions.categoryId, categoryId)
						: isNull(officerJurisdictions.categoryId),
				),
			)
			.limit(1);

		if (duplicate) {
			throw ConflictError("This officer already has an identical jurisdiction assignment.");
		}

		const [created] = await db
			.insert(officerJurisdictions)
			.values({
				userId: body.userId,
				municipalityId: body.municipalityId,
				wardId,
				categoryId,
				departmentLabel: body.departmentLabel ?? null,
				canDirectOverride: body.canDirectOverride ?? true,
				assignedById: adminUser.id,
				isActive: body.isActive ?? true,
			})
			.returning();

		if (!created) {
			throw NotFoundError("Failed to create officer jurisdiction.");
		}

		const [detail] = await hydrateJurisdictions([created]);
		if (!detail) {
			throw NotFoundError("Failed to hydrate created officer jurisdiction.");
		}
		return detail;
	},

	async updateJurisdiction(
		id: string,
		body: UpdateOfficerJurisdictionBody,
	): Promise<OfficerJurisdictionDetail> {
		const [existing] = await db
			.select()
			.from(officerJurisdictions)
			.where(eq(officerJurisdictions.id, id))
			.limit(1);

		if (!existing) {
			throw NotFoundError(`Officer jurisdiction '${id}' not found.`);
		}

		const nextWardId = body.wardId !== undefined ? body.wardId : existing.wardId;
		const nextCategoryId =
			body.categoryId !== undefined ? body.categoryId : existing.categoryId;

		if (nextWardId) {
			const [ward] = await db
				.select({ id: wards.id, municipalityId: wards.municipalityId })
				.from(wards)
				.where(eq(wards.id, nextWardId))
				.limit(1);
			if (!ward) throw NotFoundError(`Ward '${nextWardId}' not found.`);
			if (ward.municipalityId !== existing.municipalityId) {
				throw BadRequestError("Ward does not belong to the jurisdiction municipality.");
			}
		}

		if (nextCategoryId) {
			const [cat] = await db
				.select({ id: issueCategories.id })
				.from(issueCategories)
				.where(eq(issueCategories.id, nextCategoryId))
				.limit(1);
			if (!cat) throw NotFoundError(`Issue category '${nextCategoryId}' not found.`);
		}

		if (body.wardId !== undefined || body.categoryId !== undefined) {
			const [duplicate] = await db
				.select({ id: officerJurisdictions.id })
				.from(officerJurisdictions)
				.where(
					and(
						ne(officerJurisdictions.id, id),
						eq(officerJurisdictions.userId, existing.userId),
						eq(officerJurisdictions.municipalityId, existing.municipalityId),
						nextWardId
							? eq(officerJurisdictions.wardId, nextWardId)
							: isNull(officerJurisdictions.wardId),
						nextCategoryId
							? eq(officerJurisdictions.categoryId, nextCategoryId)
							: isNull(officerJurisdictions.categoryId),
					),
				)
				.limit(1);
			if (duplicate) {
				throw ConflictError("An identical jurisdiction assignment already exists.");
			}
		}

		const updateValues: Partial<typeof officerJurisdictions.$inferInsert> = {};
		if (body.wardId !== undefined) updateValues.wardId = body.wardId;
		if (body.categoryId !== undefined) updateValues.categoryId = body.categoryId;
		if (body.departmentLabel !== undefined) updateValues.departmentLabel = body.departmentLabel;
		if (body.canDirectOverride !== undefined)
			updateValues.canDirectOverride = body.canDirectOverride;
		if (body.isActive !== undefined) updateValues.isActive = body.isActive;

		const [updated] = await db
			.update(officerJurisdictions)
			.set(updateValues)
			.where(eq(officerJurisdictions.id, id))
			.returning();

		const [detail] = await hydrateJurisdictions([updated ?? existing]);
		if (!detail) {
			throw NotFoundError("Failed to hydrate officer jurisdiction.");
		}
		return detail;
	},

	async deleteJurisdiction(id: string): Promise<DeleteResponse> {
		const [existing] = await db
			.select({ id: officerJurisdictions.id })
			.from(officerJurisdictions)
			.where(eq(officerJurisdictions.id, id))
			.limit(1);

		if (!existing) {
			throw NotFoundError(`Officer jurisdiction '${id}' not found.`);
		}

		await db.delete(officerJurisdictions).where(eq(officerJurisdictions.id, id));
		return { success: true };
	},

	async getActiveJurisdictionsForUser(
		userId: string,
	): Promise<(typeof officerJurisdictions.$inferSelect)[]> {
		return db
			.select()
			.from(officerJurisdictions)
			.where(
				and(
					eq(officerJurisdictions.userId, userId),
					eq(officerJurisdictions.isActive, true),
				),
			);
	},

	async assertOfficerCoversIssue(
		authUser: AuthUser,
		issue: {
			municipalityId: string;
			wardId: string | null;
			categoryId: string;
		},
		options?: { requireDirectOverride?: boolean },
	): Promise<{ departmentLabel: string | null }> {
		if (authUser.isAdmin()) {
			return { departmentLabel: null };
		}

		const activeJurisdictions = await this.getActiveJurisdictionsForUser(authUser.id);
		const matched = activeJurisdictions.find(
			(j) =>
				j.municipalityId === issue.municipalityId &&
				(j.wardId === null || j.wardId === issue.wardId) &&
				(j.categoryId === null || j.categoryId === issue.categoryId),
		);

		if (!matched) {
			throw ForbiddenError(
				"You do not have an active municipal jurisdiction covering this issue's ward or category.",
				{
					operation: "assertOfficerCoversIssue",
					user: authUser.errorContext,
					meta: {
						municipalityId: issue.municipalityId,
						wardId: issue.wardId,
						categoryId: issue.categoryId,
					},
				},
			);
		}

		if (options?.requireDirectOverride && !matched.canDirectOverride) {
			throw ForbiddenError(
				"Your assigned jurisdiction does not permit direct status override without photo proof.",
				{
					operation: "assertOfficerCoversIssue",
					user: authUser.errorContext,
					meta: { jurisdictionId: matched.id },
				},
			);
		}

		return { departmentLabel: matched.departmentLabel ?? null };
	},
};
