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

import type { AuthUser } from "@/auth/user_class";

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

	override getSearchMap(_query: string): InferSearchFieldMap<IssueCommentSearchFilterTSchema> {
		throw new Error("Method not implemented.");
	}

	override get orderFieldMap(): InferOrderByMap<IssueCommentSearchFilterTSchema> {
		throw new Error("Method not implemented.");
	}

	override insertImpl(
		_data: InsertPrepare<IssueCommentInsertBody>,
		_user: AuthUser,
	): Promise<void> {
		throw new Error("Method not implemented.");
	}

	override updateImpl(
		_id: string,
		_data: IssueCommentUpdateBody,
		_user: AuthUser,
	): Promise<void> {
		throw new Error("Method not implemented.");
	}

	override deleteImpl(_id: string, _user: AuthUser): Promise<void> {
		throw new Error("Method not implemented.");
	}

	override selectByIdImpl(
		_id: string,
		_user: AuthUser,
		_baseConditions?: SqlQuery[],
	): Promise<IssueCommentDetails | undefined> {
		throw new Error("Method not implemented.");
	}

	override search(
		_filters: IssueCommentSearchFilter,
		_user: AuthUser,
		_baseConditions?: SqlQuery[],
	): Promise<IssueCommentSearchResult> {
		throw new Error("Method not implemented.");
	}
}

export const IssueCommentService = new _IssueCommentService();
