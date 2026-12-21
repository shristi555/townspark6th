import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
    type IssueComment,
    type IssueCommentDetails,
    type IssueCommentInsertBody,
    type IssueCommentSearchFilter,
    issueCommentSearchFilterSchema,
    type IssueCommentSearchFilterTSchema,
    type IssueCommentSearchResult,
    type IssueCommentUpdateBody,
} from "@schemas/issue_comment_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import { issueComments } from "@tables/issues";
import { and, eq, isNull } from "drizzle-orm";

import type { AuthUser } from "@/auth/user_class";
import { ForbiddenError } from "@/error_handler";

import { BaseService, type BaseTable, type InsertPrepare, type SqlQuery } from "../base_service";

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
		_user: AuthUser,
		_baseConditions?: SqlQuery[],
	): Promise<IssueCommentDetails | undefined> {
		return await db.query.issueComments.findFirst({
			where: eq(issueComments.id, id),
			with: {
				replies: true,
			},
		});
	}

	override async search(
		filters: IssueCommentSearchFilter,
		_user: AuthUser,
		baseConditions: SqlQuery[] = [],
	): Promise<IssueCommentSearchResult> {
		const dbFilters = this.buildDbFilters(filters, [
			...baseConditions,
			isNull(issueComments.parentId),
		]);

		const [data, totalItems] = await Promise.all([
			db.query.issueComments.findMany({
				...dbFilters,
				with: {
					replies: true,
				},
			}),
			db.$count(issueComments, dbFilters.where),
		]);

		return {
			data,
			meta: this.getMeta(filters, totalItems),
		};
	}
}

export const IssueCommentService = new _IssueCommentService();
