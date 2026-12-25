import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
	issueProgressSearchFilterSchema,
	type IssueProgress,
	type IssueProgressDetails,
	type IssueProgressInsertBody,
	type IssueProgressSearchFilter,
	type IssueProgressSearchFilterTSchema,
	type IssueProgressSearchResult,
	type IssueProgressUpdateBody,
} from "@schemas/issue_progress_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import type { AdminApproval, DeleteResponse } from "@schemas/utility_types";
import { issues, issueUpdates, type IssueUpdateDbInsert } from "@tables/issues";
import { eq } from "drizzle-orm";
import type { ContentType } from "elysia/types";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, NotFoundError } from "@/error_handler";

import { BaseService, type BaseTable, type InsertPrepare, type SqlQuery } from "../base_service";

class _IssueProgressService extends BaseService<
	IssueProgressInsertBody,
	IssueProgressUpdateBody,
	IssueProgress,
	IssueProgressDetails,
	IssueProgressSearchResult,
	IssueProgressSearchFilterTSchema,
	IssueProgressSearchFilter
> {
	constructor() {
		super("issue-progress", issueProgressSearchFilterSchema);
	}

	override get table(): BaseTable {
		return issueUpdates;
	}

	override get bodyParseMethod(): ContentType {
		return "multipart/form-data";
	}

	override getSearchMap(query: string): InferSearchFieldMap<IssueProgressSearchFilterTSchema> {
		return {
			title: ilike(issueUpdates.title, query),
			description: ilike(issueUpdates.description, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<IssueProgressSearchFilterTSchema> {
		return {
			title: issueUpdates.title,
			created_at: issueUpdates.createdAt,
		};
	}

	override async insertImpl(
		data: InsertPrepare<IssueProgressInsertBody>,
		user: AuthUser,
	): Promise<void> {
		await db.transaction(async (tx) => {
			const [issue] = await tx
				.select({ id: issues.id, reporterId: issues.reporterId })
				.from(issues)
				.where(eq(issues.id, data.issueId))
				.limit(1);

			if (!issue) {
				throw BadRequestError("The selected issue does not exist", {
					user: user.errorContext,
					operation: "insert issue progress",
					cause: `Issue ${data.issueId} not found`,
				});
			}

			const isAutoApproved = user.isAdmin() || issue.reporterId === user.id;
			const review = isAutoApproved ? "approved" : "pending";

			const proofImages =
				data.proofImages && data.proofImages.length > 0
					? await this.saveAllFiles(data.proofImages, user)
					: null;

			const insertData: IssueUpdateDbInsert = {
				...data,
				authorId: user.id,
				review,
				proofImages,
			};

			await tx.insert(issueUpdates).values(insertData);

			if (isAutoApproved) {
				await tx
					.update(issues)
					.set({
						status: data.newStatus,
						updatedAt: new Date(),
					})
					.where(eq(issues.id, issue.id));
			}
		});
	}

	override async update(
		_id: string,
		_data: IssueProgressUpdateBody,
		user: AppUser,
	): Promise<IssueProgress> {
		throw BadRequestError("Issue progress updates cannot be modified once created", {
			user: user.errorContext,
			operation: "update issue progress",
		});
	}

	override async updateImpl(
		_id: string,
		_data: IssueProgressUpdateBody,
		user: AuthUser,
	): Promise<void> {
		throw BadRequestError("Issue progress updates cannot be modified once created", {
			user: user.errorContext,
			operation: "update issue progress",
		});
	}

	override async delete(_id: string, user: AppUser): Promise<DeleteResponse> {
		throw BadRequestError("Issue progress updates cannot be deleted once created", {
			user: user.errorContext,
			operation: "delete issue progress",
		});
	}

	override async deleteImpl(_id: string, user: AuthUser): Promise<void> {
		throw BadRequestError("Issue progress updates cannot be deleted once created", {
			user: user.errorContext,
			operation: "delete issue progress",
		});
	}

	override async search(
		_filters: IssueProgressSearchFilter,
		user: AppUser,
		_baseConditions: SqlQuery[] = [],
	): Promise<IssueProgressSearchResult> {
		throw BadRequestError("Searching issue progress updates is not supported", {
			user: user.errorContext,
			operation: "search issue progress",
		});
	}

	override async selectByIdImpl(
		id: string,
		_user: AppUser,
		_baseConditions: SqlQuery[] = [],
	): Promise<IssueProgressDetails | undefined> {
		const res: IssueProgressDetails | undefined = await db.query.issueUpdates.findFirst({
			where: eq(issueUpdates.id, id),
			with: {
				author: true,
			},
		});

		return res;
	}

	async approve(
		progressId: string,
		data: AdminApproval,
		user: AppUser,
	): Promise<IssueProgressDetails> {
		user.ensureAdmin({
			operation: "approve issue progress",
			user: user.errorContext,
		});

		await db.transaction(async (tx) => {
			const [existing] = await tx
				.select()
				.from(issueUpdates)
				.where(eq(issueUpdates.id, progressId))
				.limit(1);

			if (!existing) {
				throw NotFoundError(
					`The ${this.collectionName} with ${progressId} does not exist`,
					{
						user: user.errorContext,
						operation: "approve issue progress",
						cause: `Progress update ${progressId} not found`,
					},
				);
			}

			if (existing.review !== "pending") {
				throw BadRequestError(`Progress update has already been ${existing.review}`, {
					user: user.errorContext,
					operation: "approve issue progress",
					cause: `Current review status is ${existing.review}`,
				});
			}

			const nextReview = data.isApproved ? "approved" : "rejected";

			await tx
				.update(issueUpdates)
				.set({
					review: nextReview,
					reviewReason: data.reason,
					updatedAt: new Date(),
				})
				.where(eq(issueUpdates.id, progressId));

			if (data.isApproved) {
				await tx
					.update(issues)
					.set({
						status: existing.newStatus,
						updatedAt: new Date(),
					})
					.where(eq(issues.id, existing.issueId));
			}
		});

		return await this.selectById(progressId, user);
	}
}

export const IssueProgressService = new _IssueProgressService();
