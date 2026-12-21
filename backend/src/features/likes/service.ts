import { db } from "@orm/client";
import { cleanSearchQuery, ilike } from "@orm/core";
import type {
	IssueLikeSearchFilter,
	IssueLikeSearchResult,
	IssueLikeStatus,
	IssueLikeToggleResponse,
} from "@schemas/issue_like_models";
import { user } from "@tables/auth";
import { issueLikes } from "@tables/issues";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";

import type { SqlQuery } from "../base_service";

/**
 * Service for managing issue likes (`issue_likes` uses a composite PK `(issueId, userId)`
 * and does not have `id`/`updatedAt` or update/media semantics, so it does not extend `BaseService`).
 */
class _IssueLikeService {
	async toggle(issueId: string, user: AppUser): Promise<IssueLikeToggleResponse> {
		user.ensureLoggedIn();

		return await db.transaction(async (tx) => {
			const deleted = await tx
				.delete(issueLikes)
				.where(and(eq(issueLikes.issueId, issueId), eq(issueLikes.userId, user.id)))
				.returning({ issueId: issueLikes.issueId });

			let isLiked: boolean;
			if (deleted.length > 0) {
				isLiked = false;
			} else {
				await tx.insert(issueLikes).values({ issueId, userId: user.id });
				isLiked = true;
			}

			const likesCount = await tx.$count(issueLikes, eq(issueLikes.issueId, issueId));
			return { issueId, isLiked, likesCount };
		});
	}

	async like(issueId: string, user: AppUser): Promise<IssueLikeToggleResponse> {
		user.ensureLoggedIn();

		await db.insert(issueLikes).values({ issueId, userId: user.id }).onConflictDoNothing();
		const likesCount = await db.$count(issueLikes, eq(issueLikes.issueId, issueId));
		return { issueId, isLiked: true, likesCount };
	}

	async unlike(issueId: string, user: AppUser): Promise<IssueLikeToggleResponse> {
		user.ensureLoggedIn();

		await db
			.delete(issueLikes)
			.where(and(eq(issueLikes.issueId, issueId), eq(issueLikes.userId, user.id)));
		const likesCount = await db.$count(issueLikes, eq(issueLikes.issueId, issueId));
		return { issueId, isLiked: false, likesCount };
	}

	async getStatus(issueId: string, user: AppUser): Promise<IssueLikeStatus> {
		user.ensureLoggedIn();

		const [stats] = await db
			.select({
				likesCount: count(),
				isLiked: sql<boolean>`coalesce(bool_or(${issueLikes.userId} = ${user.id}), false)`,
			})
			.from(issueLikes)
			.where(eq(issueLikes.issueId, issueId));

		return {
			issueId,
			isLiked: stats?.isLiked ?? false,
			likesCount: stats?.likesCount ?? 0,
		};
	}

	async searchByIssue(
		issueId: string,
		filters: IssueLikeSearchFilter,
		_user: AuthUser,
		baseConditions: SqlQuery[] = [],
	): Promise<IssueLikeSearchResult> {
		const cleanQuery = cleanSearchQuery(filters.searchQuery ?? "");
		const where = and(
			eq(issueLikes.issueId, issueId),
			...baseConditions,
			cleanQuery ? ilike(user.name, cleanQuery) : undefined,
		);
		const orderBy =
			filters.orderByDirection === "descending"
				? desc(issueLikes.createdAt)
				: asc(issueLikes.createdAt);

		const [data, totalItems] = await Promise.all([
			db
				.select({
					issueId: issueLikes.issueId,
					userId: issueLikes.userId,
					createdAt: issueLikes.createdAt,
					user: {
						id: user.id,
						name: user.name,
						image: user.image,
					},
				})
				.from(issueLikes)
				.innerJoin(user, eq(issueLikes.userId, user.id))
				.where(where)
				.orderBy(orderBy)
				.limit(filters.limit)
				.offset((filters.page - 1) * filters.limit),
			db
				.select({ count: count() })
				.from(issueLikes)
				.innerJoin(user, eq(issueLikes.userId, user.id))
				.where(where)
				.then((r) => r[0]?.count ?? 0),
		]);

		const totalPages = Math.max(1, Math.ceil(totalItems / filters.limit));
		const page = Math.min(filters.page, totalPages);

		return {
			data,
			meta: {
				limit: filters.limit,
				page,
				totalItems,
				totalPages,
				hasNextPage: page < totalPages,
				hasPreviousPage: page > 1,
			},
		};
	}
}

export const IssueLikeService = new _IssueLikeService();
