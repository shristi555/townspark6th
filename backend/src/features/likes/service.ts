import { db } from "@orm/client";
import type { IssueLikeToggleResponse } from "@schemas/issue_like_models";
import { issueLikes } from "@tables/issues";
import { and, eq } from "drizzle-orm";

import type { AppUser } from "@/auth/user_class";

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
}

export const IssueLikeService = new _IssueLikeService();
