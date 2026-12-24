import { issueCommentLikes, issueComments } from "@database/tables";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
	issueCommentSearchFilterSchema,
	type IssueComment,
	type IssueCommentDetails,
	type IssueCommentInsertBody,
	type IssueCommentSearchFilter,
	type IssueCommentSearchFilterTSchema,
	type IssueCommentSearchResult,
	type IssueCommentUpdateBody,
} from "@schemas/issue_comment_models";
import type { ToggleLikeResponse } from "@schemas/issue_like_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import { and, eq, sql, type AnyColumn } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, ForbiddenError } from "@/error_handler";

import {
	BaseService,
	qualifiedCol,
	type BaseTable,
	type InsertPrepare,
	type SqlQuery,
} from "../base_service";

export function getCommentExtraFields(user: AppUser, commentIdCol: AnyColumn = issueComments.id) {
	return {
		totalLikes:
			sql<number>`(select count(*) from ${issueCommentLikes} where ${qualifiedCol(issueCommentLikes.commentId)} = ${qualifiedCol(commentIdCol)})`
				.mapWith(Number)
				.as("totalLikes"),
		isLiked: user.id
			? sql<boolean>`exists(select 1 from ${issueCommentLikes} where ${qualifiedCol(issueCommentLikes.commentId)} = ${qualifiedCol(commentIdCol)} and ${qualifiedCol(issueCommentLikes.userId)} = ${user.id})`
					.mapWith(Boolean)
					.as("isLiked")
			: sql<boolean>`false`.mapWith(Boolean).as("isLiked"),
	};
}

class _IssueCommentService extends BaseService<
	IssueCommentInsertBody,
	IssueCommentUpdateBody,
	IssueComment,
	IssueCommentDetails,
	IssueCommentSearchResult,
	IssueCommentSearchFilterTSchema,
	IssueCommentSearchFilter
> {
	constructor() {
		super("issue_comments", issueCommentSearchFilterSchema);
	}

	override get table(): BaseTable {
		return issueComments;
	}

	override getSearchMap(query: string): InferSearchFieldMap<IssueCommentSearchFilterTSchema> {
		return {
			body: ilike(issueComments.body, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<IssueCommentSearchFilterTSchema> {
		return {
			created_at: issueComments.createdAt,
		};
	}

	override async insertImpl(
		data: InsertPrepare<IssueCommentInsertBody>,
		user: AuthUser,
	): Promise<void> {
		await db.insert(issueComments).values({
			...data,
			userId: user.id,
		});
	}

	override async updateImpl(
		id: string,
		data: IssueCommentUpdateBody,
		user: AuthUser,
	): Promise<void> {
		const updated = await db
			.update(issueComments)
			.set(data)
			.where(and(eq(issueComments.id, id), eq(issueComments.userId, user.id)))
			.returning({ id: issueComments.id });

		if (updated.length === 0) {
			throw ForbiddenError("You can only edit your own comments", {
				user: user.errorContext,
				operation: "update issue_comments",
			});
		}
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<void> {
		const deleted = await db
			.delete(issueComments)
			.where(and(eq(issueComments.id, id), eq(issueComments.userId, user.id)))
			.returning({ id: issueComments.id });

		if (deleted.length === 0) {
			throw ForbiddenError("You can only delete your own comments", {
				user: user.errorContext,
				operation: "delete issue_comments",
			});
		}
	}

	override async selectByIdImpl(
		id: string,
		user: AppUser,
		_baseConditions?: SqlQuery[],
	): Promise<IssueCommentDetails | undefined> {
		return await db.query.issueComments.findFirst({
			where: eq(issueComments.id, id),
			extras: (fields) => getCommentExtraFields(user, fields.id),
			with: {
				replies: {
					extras: (fields) => getCommentExtraFields(user, fields.id),
					with: {
						author: true,
					},
				},
				author: true,
			},
		});
	}

	override async search(
		filters: IssueCommentSearchFilter,
		_user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<IssueCommentSearchResult> {
		throw BadRequestError(`Comments cannot be searched, `);
	}

	async toggleLike(commentId: string, user: AppUser): Promise<ToggleLikeResponse> {
		user.ensureLoggedIn();

		return await db.transaction(async (tx) => {
			const deleted = await tx
				.delete(issueCommentLikes)
				.where(
					and(
						eq(issueCommentLikes.commentId, commentId),
						eq(issueCommentLikes.userId, user.id),
					),
				)
				.returning({ commentId: issueCommentLikes.commentId });

			let isLiked: boolean;
			if (deleted.length > 0) {
				isLiked = false;
			} else {
				await tx.insert(issueCommentLikes).values({ commentId, userId: user.id });
				isLiked = true;
			}

			const likesCount = await tx.$count(
				issueCommentLikes,
				eq(issueCommentLikes.commentId, commentId),
			);
			return { isLiked, newLikes: likesCount };
		});
	}
}

export const IssueCommentService = new _IssueCommentService();
