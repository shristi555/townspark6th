import { db } from "@orm/client";
import { ilike } from "@orm/core";
import type { ToggleLikeResponse } from "@schemas/issue_like_models";
import {
	issueSearchFilterSchema,
	type Issue,
	type IssueDetails,
	type IssueInsertBody,
	type IssueSearchFilter,
	type IssueSearchFilterTSchema,
	type IssueSearchResult,
	type IssueUpdateBody,
} from "@schemas/issue_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import { issueCategories } from "@tables/categories";
import { issueComments, issueLikes, issues, type IssueDbInsert } from "@tables/issues";
import { and, eq, isNull, sql, type AnyColumn } from "drizzle-orm";
import type { ContentType } from "elysia/types";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError } from "@/error_handler";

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

	async deleteImpl(id: string, user: AuthUser): Promise<void> {
		const existing = await this.selectById(id, user);

		// likes, comments and progress updates are removed by the `on delete cascade`
		await db.delete(issues).where(eq(issues.id, id));
		await this.deleteAllFiles(existing.images, user);
	}

	async selectByIdImpl(
		id: string,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<IssueDetails | undefined> {
		const res: IssueDetails | undefined = await db.query.issues.findFirst({
			where: eq(issues.id, id),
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

		return res;
	}

	async search(
		filters: IssueSearchFilter,
		user: AppUser,
		baseConditions: SqlQuery[] = [],
	): Promise<IssueSearchResult> {
		const conditions = [
			...baseConditions,
			this.buildTimeRangeCondition(issues.createdAt, filters.timeRange),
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
