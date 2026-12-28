import { db } from "@orm/client";
import { ilike } from "@orm/core";
import type { ToggleLikeResponse } from "@schemas/issue_like_models";
import {
	issueSearchFilterSchema,
	type Issue,
	type IssueDeleteBody,
	type IssueDetails,
	type IssueInsertBody,
	type IssueSearchFilter,
	type IssueSearchFilterTSchema,
	type IssueSearchResult,
	type IssueUpdateBody,
} from "@schemas/issue_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import type { DeleteResponse } from "@schemas/utility_types";
import { issueCategories } from "@tables/categories";
import { issueComments, issueLikes, issues, type IssueDbInsert } from "@tables/issues";
import { and, eq, inArray, isNull, sql, type AnyColumn } from "drizzle-orm";
import type { ContentType } from "elysia/types";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/error_handler";

import {
	BaseService,
	checkIdExists,
	qualifiedCol,
	type BaseTable,
	type InsertPrepare,
	type SqlQuery,
} from "../base_service";
import { getCommentExtraFields } from "../comments/service";

export function getExtraFields(user: AppUser, issueIdCol: AnyColumn = issues.id) {
	return {
		likesCount:
			sql<number>`(select count(*) from ${issueLikes} where ${qualifiedCol(issueLikes.issueId)} = ${qualifiedCol(issueIdCol)})`
				.mapWith(Number)
				.as("likesCount"),
		commentsCount:
			sql<number>`(select count(*) from ${issueComments} where ${qualifiedCol(issueComments.issueId)} = ${qualifiedCol(issueIdCol)})`
				.mapWith(Number)
				.as("commentsCount"),
		isLiked: user.id
			? sql<boolean>`exists(select 1 from ${issueLikes} where ${qualifiedCol(issueLikes.issueId)} = ${qualifiedCol(issueIdCol)} and ${qualifiedCol(issueLikes.userId)} = ${user.id})`
					.mapWith(Boolean)
					.as("isLiked")
			: sql<boolean>`false`.mapWith(Boolean).as("isLiked"),
	};
}

class _IssueService extends BaseService<
	IssueInsertBody,
	IssueUpdateBody,
	Issue,
	IssueDetails,
	IssueSearchResult,
	IssueSearchFilterTSchema,
	IssueSearchFilter
> {
	override get table(): BaseTable {
		return issues;
	}

	override get bodyParseMethod(): ContentType {
		return "multipart/form-data";
	}
	constructor() {
		super("issues", issueSearchFilterSchema);
	}

	override getSearchMap(query: string): InferSearchFieldMap<IssueSearchFilterTSchema> {
		return {
			name: ilike(issues.name, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<IssueSearchFilterTSchema> {
		return {
			name: issues.name,
			category: issueCategories.name,
			creation_time: issues.createdAt,
		};
	}

	async insertImpl(data: InsertPrepare<IssueInsertBody>, user: AuthUser): Promise<void> {
		await db.transaction(async (tx) => {
			await this.assertCategoryExists(data.categoryId, user);
			// await this.assertMunicipalityExists(data.municipalityId, user);

			const images = await this.saveAllFiles(data.images, user);

			const insertData: IssueDbInsert = {
				...data,
				images: images,
				reporterId: user.id,
			};
			await tx.insert(issues).values(insertData);
		});
	}
	async updateImpl(id: string, data: IssueUpdateBody, user: AuthUser): Promise<void> {
		const existing = await this.selectById(id, user);
		if (data.categoryId) {
			await this.assertCategoryExists(data.categoryId, user);
		}
		// if (data.municipalityId) {
		// 	await this.assertMunicipalityExists(data.municipalityId, user);
		// }

		let images = existing.images;
		const oldImages = existing.images;

		// replace images only when new ones are actually uploaded
		// currently we must delete the old to update the new one,
		if (data.images) {
			images = await this.saveAllFiles(data.images, user);
		}

		await db
			.update(issues)
			.set({
				...data,
				images,
			})
			.where(eq(issues.id, id));

		await this.deleteAllFiles(existing.images, user); // only delete the old if update was sucessful
	}

	async deleteImpl(_id: string, user: AuthUser): Promise<void> {
		throw BadRequestError("Deletion reason is required to soft-delete an issue", {
			user: user.errorContext,
			operation: "delete issue",
		});
	}

	async softDelete(id: string, body: IssueDeleteBody, user: AppUser): Promise<DeleteResponse> {
		user.ensureLoggedIn({
			operation: "soft delete issue",
			user: user.errorContext,
		});

		const trimmedReason = body.reason.trim();
		if (trimmedReason.length < 3 || trimmedReason.length > 500) {
			throw BadRequestError("Deletion reason must be between 3 and 500 characters", {
				user: user.errorContext,
				operation: "soft delete issue",
				cause: "Empty or invalid deletion reason after trimming",
			});
		}

		const existing = await db.query.issues.findFirst({
			where: eq(issues.id, id),
			columns: {
				id: true,
				reporterId: true,
				isDeleted: true,
			},
		});

		if (!existing) {
			throw NotFoundError(`The ${this.collectionName} with ${id} does not exist`, {
				user: user.errorContext,
				cause: "Item not found in the database",
				operation: "soft delete issue",
			});
		}

		if (!user.isAdmin() && existing.reporterId !== user.id) {
			throw ForbiddenError("You do not have permission to delete this issue", {
				user: user.errorContext,
				operation: "soft delete issue",
				cause: `User ${user.id} is neither admin nor reporter ${existing.reporterId}`,
			});
		}

		if (existing.isDeleted) {
			throw BadRequestError("This issue has already been deleted", {
				user: user.errorContext,
				operation: "soft delete issue",
				cause: `Issue ${id} is already soft-deleted`,
			});
		}

		const now = new Date();
		await db
			.update(issues)
			.set({
				isDeleted: true,
				deleteReason: trimmedReason,
				deletedAt: now,
				deletedBy: user.id,
				updatedAt: now,
			})
			.where(eq(issues.id, id));

		return { success: true, message: `${this.collectionName} deleted successfully` };
	}

	async selectByIdImpl(
		id: string,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<IssueDetails | undefined> {
		const res: IssueDetails | undefined = await db.query.issues.findFirst({
			where: and(eq(issues.id, id), ...baseConditions),
			extras: (fields) => getExtraFields(user, fields.id),
			with: {
				category: true,
				reporter: true,
				updates: {
					orderBy: (updates, { desc }) => [desc(updates.createdAt)],
				},
				municipality: true,
				comments: {
					where: isNull(issueComments.parentId),
					orderBy: (comments, { desc }) => [desc(comments.createdAt)],
					extras: (fields) => getCommentExtraFields(user, fields.id),
					with: {
						replies: {
							orderBy: (replies, { asc }) => [asc(replies.createdAt)],
							extras: (fields) => getCommentExtraFields(user, fields.id),
							with: {
								author: true,
							},
						},
						author: true,
					},
				},
			},
		});

		if (!res) return undefined;
		if (res.isDeleted && !user.isAdmin() && res.reporterId !== user.id) {
			return undefined;
		}

		return res;
	}

	private async searchWithConditions(
		filters: IssueSearchFilter,
		user: AppUser,
		extraConditions: SqlQuery[] = [],
	): Promise<IssueSearchResult> {
		const trimmedCategory = filters.category?.trim();
		const conditions: SqlQuery[] = [
			...extraConditions,
			this.buildTimeRangeCondition(issues.createdAt, filters.timeRange),
			filters.categoryId ? eq(issues.categoryId, filters.categoryId) : undefined,
			filters.status ? eq(issues.status, filters.status) : undefined,
			trimmedCategory
				? inArray(
						issues.categoryId,
						db
							.select({ id: issueCategories.id })
							.from(issueCategories)
							.where(
								eq(
									sql`lower(${issueCategories.name})`,
									trimmedCategory.toLowerCase(),
								),
							),
					)
				: undefined,
		];

		// count first, so a page past the end is clamped *before* the offset is computed
		const dbFilters = this.buildDbFilters(filters, conditions);

		const [data, count] = await Promise.all([
			db.query.issues.findMany({
				...dbFilters,
				extras: (fields) => getExtraFields(user, fields.id),
				with: {
					category: true,
					reporter: true,
					municipality: true,
				},
			}),
			db.$count(issues, dbFilters.where),
		]);

		const meta = this.getMeta(filters, count);
		return { data, meta };
	}

	async search(
		filters: IssueSearchFilter,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<IssueSearchResult> {
		return await this.searchWithConditions(filters, user, [
			eq(issues.isDeleted, false),
			...baseConditions,
		]);
	}

	async searchDeleted(filters: IssueSearchFilter, user: AppUser): Promise<IssueSearchResult> {
		user.ensureLoggedIn({
			operation: "search deleted issues",
			user: user.errorContext,
		});

		const conditions: SqlQuery[] = [eq(issues.isDeleted, true)];
		if (!user.isAdmin() || filters.mine === true) {
			conditions.push(eq(issues.reporterId, user.id));
		}

		return await this.searchWithConditions(filters, user, conditions);
	}

	private async assertCategoryExists(categoryId: string, user: AppUser): Promise<void> {
		const exists = await checkIdExists(issueCategories, categoryId);

		if (!exists) {
			throw BadRequestError("The selected category does not exist", {
				user: user.errorContext,
				cause: `Category ${categoryId} not found`,
			});
		}
	}

	// private async assertMunicipalityExists(municipalityId: string, user: AppUser): Promise<void> {
	// 	const exists = await checkIdExists(municipalities, municipalityId);
	// 	if (!exists) {
	// 		throw BadRequestError("The selected municipality does not exist", {
	// 			user: user.errorContext,
	// 			cause: `Municipality ${municipalityId} not found`,
	// 		});
	// 	}
	// }

	async toggleLike(issueId: string, user: AppUser): Promise<ToggleLikeResponse> {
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
			return { isLiked, newLikes: likesCount };
		});
	}
}

export const IssueService = new _IssueService();
