import { db } from "@database/db";
import {
	commentHelpfulVotes,
	issueComments,
	issueLikes,
	issues,
	user,
	userProfiles,
} from "@database/tables";
import type {
	CreateIssueCommentBody,
	IssueCommentItem,
	IssueCommentListResponse,
	IssueCommentQuery,
	IssueCommentReplyItem,
	ToggleCommentHelpfulResponse,
	ToggleIssueLikeResponse,
	UpdateIssueCommentBody,
} from "@database/typebox_types/engagement_model";
import type { DeleteResponse } from "@database/typebox_types/utility_types";
import { BadRequestError, ForbiddenError, NotFoundError } from "@error";
import { and, asc, count, eq, inArray, isNull, sql } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { NotificationsService } from "@/features/notifications/service";
import { buildPaginationMeta, mapAuthor, normalizePagination } from "@/features/shared/query_utils";

async function hydrateComments(
	rows: (typeof issueComments.$inferSelect)[],
	viewerUserId?: string,
	repliesByParent?: Map<string, (typeof issueComments.$inferSelect)[]>,
): Promise<IssueCommentItem[]> {
	if (rows.length === 0) return [];

	const allReplies = repliesByParent ? Array.from(repliesByParent.values()).flat() : [];
	const allComments = [...rows, ...allReplies];
	const allCommentIds = allComments.map((c) => c.id);
	const authorIds = Array.from(new Set(allComments.map((c) => c.authorId)));

	const [userRows, profileRows, voteRows] = await Promise.all([
		db.select().from(user).where(inArray(user.id, authorIds)),
		db.select().from(userProfiles).where(inArray(userProfiles.userId, authorIds)),
		viewerUserId && allCommentIds.length > 0
			? db
					.select({ commentId: commentHelpfulVotes.commentId })
					.from(commentHelpfulVotes)
					.where(
						and(
							inArray(commentHelpfulVotes.commentId, allCommentIds),
							eq(commentHelpfulVotes.userId, viewerUserId),
						),
					)
			: Promise.resolve([]),
	]);

	const profileMap = new Map(profileRows.map((p) => [p.userId, p]));
	const authorMap = new Map(userRows.map((u) => [u.id, mapAuthor(u, profileMap.get(u.id))]));
	const votedSet = new Set(voteRows.map((v) => v.commentId));

	const toReplyItem = (row: typeof issueComments.$inferSelect): IssueCommentReplyItem => {
		const author = authorMap.get(row.authorId);
		if (!author) throw NotFoundError(`Author '${row.authorId}' not found for comment '${row.id}'.`);
		return {
			id: row.id,
			issueId: row.issueId,
			authorId: row.authorId,
			parentCommentId: row.parentCommentId ?? null,
			body: row.body,
			isOfficialNotice: Boolean(row.isOfficialNotice),
			helpfulCount: row.helpfulCount,
			deletedAt: row.deletedAt ?? null,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
			author,
			...(viewerUserId ? { isHelpfulVoted: votedSet.has(row.id) } : {}),
		};
	};

	return rows.map((row) => ({
		...toReplyItem(row),
		...(repliesByParent
			? { replies: (repliesByParent.get(row.id) ?? []).map(toReplyItem) }
			: {}),
	}));
}

export const EngagementService = {
	async toggleIssueLike(issueId: string, authUser: AuthUser): Promise<ToggleIssueLikeResponse> {
		return db.transaction(async (tx) => {
			const [issueRow] = await tx
				.select({ id: issues.id, status: issues.status })
				.from(issues)
				.where(eq(issues.id, issueId))
				.limit(1);

			if (!issueRow || issueRow.status === "draft") {
				throw NotFoundError(`Civic issue '${issueId}' not found.`);
			}

			const deleted = await tx
				.delete(issueLikes)
				.where(and(eq(issueLikes.issueId, issueId), eq(issueLikes.userId, authUser.id)))
				.returning({ issueId: issueLikes.issueId });

			let isLiked = false;
			if (deleted.length === 0) {
				await tx
					.insert(issueLikes)
					.values({ issueId, userId: authUser.id })
					.onConflictDoNothing();
				isLiked = true;
			}

			const [countRow] = await tx
				.select({ total: count() })
				.from(issueLikes)
				.where(eq(issueLikes.issueId, issueId));
			const likesCount = Number(countRow?.total ?? 0);

			await tx.update(issues).set({ likesCount }).where(eq(issues.id, issueId));

			return {
				issueId,
				isLiked,
				likesCount,
			};
		});
	},

	async listComments(
		issueId: string,
		query: IssueCommentQuery,
		viewer?: AppUser,
	): Promise<IssueCommentListResponse> {
		const [issueRow] = await db
			.select({ id: issues.id, status: issues.status })
			.from(issues)
			.where(eq(issues.id, issueId))
			.limit(1);

		if (!issueRow || issueRow.status === "draft") {
			throw NotFoundError(`Civic issue '${issueId}' not found.`);
		}

		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [
			eq(issueComments.issueId, issueId),
			isNull(issueComments.parentCommentId),
			isNull(issueComments.deletedAt),
		];
		if (query.officialOnly) {
			conditions.push(eq(issueComments.isOfficialNotice, true));
		}

		const whereClause = and(...conditions);

		const [topLevelRows, totalRows] = await Promise.all([
			db
				.select()
				.from(issueComments)
				.where(whereClause)
				.orderBy(asc(issueComments.createdAt))
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(issueComments).where(whereClause),
		]);

		let repliesByParent: Map<string, (typeof issueComments.$inferSelect)[]> | undefined;
		if (query.includeReplies !== false && topLevelRows.length > 0) {
			const parentIds = topLevelRows.map((c) => c.id);
			const replyRows = await db
				.select()
				.from(issueComments)
				.where(
					and(
						eq(issueComments.issueId, issueId),
						inArray(issueComments.parentCommentId, parentIds),
						isNull(issueComments.deletedAt),
					),
				)
				.orderBy(asc(issueComments.createdAt));

			repliesByParent = new Map();
			for (const r of replyRows) {
				if (!r.parentCommentId) continue;
				const list = repliesByParent.get(r.parentCommentId) ?? [];
				list.push(r);
				repliesByParent.set(r.parentCommentId, list);
			}
		}

		return {
			data: await hydrateComments(topLevelRows, viewer?.id, repliesByParent),
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},

	async createComment(
		issueId: string,
		body: CreateIssueCommentBody,
		authUser: AuthUser,
	): Promise<IssueCommentItem> {
		const trimmedBody = body.body.trim();
		if (trimmedBody.length === 0) {
			throw BadRequestError("Comment body cannot be empty.");
		}

		const [issueRow] = await db.select().from(issues).where(eq(issues.id, issueId)).limit(1);
		if (!issueRow || issueRow.status === "draft") {
			throw NotFoundError(`Civic issue '${issueId}' not found.`);
		}

		const isOfficialNotice = Boolean(body.isOfficialNotice);
		if (isOfficialNotice && !authUser.isOfficialStaff()) {
			throw ForbiddenError(
				"Only Social Workers, Municipal Officers, or Admins may post official notices.",
			);
		}

		const parentCommentId = body.parentCommentId ?? null;
		if (parentCommentId) {
			const [parent] = await db
				.select()
				.from(issueComments)
				.where(
					and(
						eq(issueComments.id, parentCommentId),
						eq(issueComments.issueId, issueId),
						isNull(issueComments.deletedAt),
					),
				)
				.limit(1);
			if (!parent) {
				throw NotFoundError(`Parent comment '${parentCommentId}' not found on this issue.`);
			}
			if (parent.parentCommentId !== null) {
				throw BadRequestError("Replies can only target top-level comments.");
			}
		}

		const created = await db.transaction(async (tx) => {
			const [inserted] = await tx
				.insert(issueComments)
				.values({
					issueId,
					authorId: authUser.id,
					parentCommentId,
					body: trimmedBody,
					isOfficialNotice,
				})
				.returning();

			if (!inserted) {
				throw BadRequestError("Failed to create comment.");
			}

			await tx
				.update(issues)
				.set({ commentsCount: sql`${issues.commentsCount} + 1` })
				.where(eq(issues.id, issueId));

			if (isOfficialNotice) {
				await NotificationsService.notifyOfficialCommentPosted(tx, {
					issue: issueRow,
					actorId: authUser.id,
					commentBody: trimmedBody,
				});
			}

			return inserted;
		});

		const [hydrated] = await hydrateComments([created], authUser.id);
		if (!hydrated) {
			throw NotFoundError("Failed to hydrate created comment.");
		}
		return hydrated;
	},

	async updateComment(
		issueId: string,
		commentId: string,
		body: UpdateIssueCommentBody,
		authUser: AuthUser,
	): Promise<IssueCommentItem> {
		const trimmedBody = body.body.trim();
		if (trimmedBody.length === 0) {
			throw BadRequestError("Comment body cannot be empty.");
		}

		const [existing] = await db
			.select()
			.from(issueComments)
			.where(
				and(
					eq(issueComments.id, commentId),
					eq(issueComments.issueId, issueId),
					isNull(issueComments.deletedAt),
				),
			)
			.limit(1);

		if (!existing) {
			throw NotFoundError(`Comment '${commentId}' not found on this issue.`);
		}

		if (existing.authorId !== authUser.id) {
			throw ForbiddenError("You can only edit your own comments.");
		}

		const [updated] = await db
			.update(issueComments)
			.set({ body: trimmedBody })
			.where(eq(issueComments.id, commentId))
			.returning();

		const [hydrated] = await hydrateComments([updated ?? existing], authUser.id);
		if (!hydrated) {
			throw NotFoundError("Failed to hydrate updated comment.");
		}
		return hydrated;
	},

	async deleteComment(
		issueId: string,
		commentId: string,
		authUser: AuthUser,
	): Promise<DeleteResponse> {
		const [existing] = await db
			.select()
			.from(issueComments)
			.where(
				and(
					eq(issueComments.id, commentId),
					eq(issueComments.issueId, issueId),
					isNull(issueComments.deletedAt),
				),
			)
			.limit(1);

		if (!existing) {
			throw NotFoundError(`Comment '${commentId}' not found on this issue.`);
		}

		if (existing.authorId !== authUser.id && !authUser.isAdmin()) {
			throw ForbiddenError("You do not have permission to delete this comment.");
		}

		const now = new Date();
		await db.transaction(async (tx) => {
			const softDeletedReplies = await tx
				.update(issueComments)
				.set({ deletedAt: now })
				.where(
					and(
						eq(issueComments.parentCommentId, commentId),
						isNull(issueComments.deletedAt),
					),
				)
				.returning({ id: issueComments.id });

			const softDeletedSelf = await tx
				.update(issueComments)
				.set({ deletedAt: now })
				.where(and(eq(issueComments.id, commentId), isNull(issueComments.deletedAt)))
				.returning({ id: issueComments.id });

			const totalRemoved = softDeletedSelf.length + softDeletedReplies.length;
			if (totalRemoved > 0) {
				await tx
					.update(issues)
					.set({
						commentsCount: sql`CASE WHEN ${issues.commentsCount} >= ${totalRemoved} THEN ${issues.commentsCount} - ${totalRemoved} ELSE 0 END`,
					})
					.where(eq(issues.id, issueId));
			}
		});

		return { success: true };
	},

	async toggleCommentHelpful(
		issueId: string,
		commentId: string,
		authUser: AuthUser,
	): Promise<ToggleCommentHelpfulResponse> {
		return db.transaction(async (tx) => {
			const [commentRow] = await tx
				.select({ id: issueComments.id })
				.from(issueComments)
				.where(
					and(
						eq(issueComments.id, commentId),
						eq(issueComments.issueId, issueId),
						isNull(issueComments.deletedAt),
					),
				)
				.limit(1);

			if (!commentRow) {
				throw NotFoundError(`Comment '${commentId}' not found on this issue.`);
			}

			const deleted = await tx
				.delete(commentHelpfulVotes)
				.where(
					and(
						eq(commentHelpfulVotes.commentId, commentId),
						eq(commentHelpfulVotes.userId, authUser.id),
					),
				)
				.returning({ commentId: commentHelpfulVotes.commentId });

			let isHelpful = false;
			if (deleted.length === 0) {
				await tx
					.insert(commentHelpfulVotes)
					.values({ commentId, userId: authUser.id })
					.onConflictDoNothing();
				isHelpful = true;
			}

			const [countRow] = await tx
				.select({ total: count() })
				.from(commentHelpfulVotes)
				.where(eq(commentHelpfulVotes.commentId, commentId));
			const helpfulCount = Number(countRow?.total ?? 0);

			await tx
				.update(issueComments)
				.set({ helpfulCount })
				.where(eq(issueComments.id, commentId));

			return {
				commentId,
				isHelpful,
				helpfulCount,
			};
		});
	},
};
