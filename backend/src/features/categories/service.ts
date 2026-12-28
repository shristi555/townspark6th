import { issueCategories, issues } from "@database/tables";
import { db } from "@orm/client";
import { ilike } from "@orm/core";
import {
	type IssueCategory,
	type IssueCategoryDetails,
	type IssueCategoryInsertBody,
	type IssueCategorySearchFilter,
	issueCategorySearchFilterSchema,
	type IssueCategorySearchFilterTSchema,
	type IssueCategorySearchResult,
	type IssueCategoryUpdateBody,
} from "@schemas/category_models";
import type { InferOrderByMap, InferSearchFieldMap } from "@schemas/search_filters";
import type { DeleteResponse } from "@schemas/utility_types";
import { and, count, eq, ne, sql } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError, ConflictError } from "@/error_handler";

import { BaseService, type BaseTable, type InsertPrepare, type SqlQuery } from "../base_service";

class _CategoryService extends BaseService<
	IssueCategoryInsertBody,
	IssueCategoryUpdateBody,
	IssueCategory,
	IssueCategoryDetails,
	IssueCategorySearchResult,
	IssueCategorySearchFilterTSchema,
	IssueCategorySearchFilter
> {
	constructor() {
		super("issue_categories", issueCategorySearchFilterSchema);
	}

	override get table(): BaseTable {
		return issueCategories;
	}

	override getSearchMap(query: string): InferSearchFieldMap<IssueCategorySearchFilterTSchema> {
		return {
			name: ilike(issueCategories.name, query),
		};
	}

	override get orderFieldMap(): InferOrderByMap<IssueCategorySearchFilterTSchema> {
		return {
			name: issueCategories.name,
		};
	}

	override async insertImpl(
		data: InsertPrepare<IssueCategoryInsertBody>,
		user: AuthUser,
	): Promise<void> {
		user.ensureAdmin({
			operation: "create issue category",
			user: user.errorContext,
		});

		const trimmedName = data.name.trim();
		if (trimmedName.length < 2) {
			throw BadRequestError("Category name must be at least 2 characters long", {
				user: user.errorContext,
				operation: "create issue category",
				cause: "Category name is empty or too short after trimming",
			});
		}

		await db.transaction(async (trans) => {
			const existing = await trans
				.select({ id: issueCategories.id })
				.from(issueCategories)
				.where(eq(sql`lower(${issueCategories.name})`, trimmedName.toLowerCase()))
				.limit(1);

			if (existing.length > 0) {
				throw BadRequestError(
					`The issue category with the name "${trimmedName}" already exists`,
					{
						user: user.errorContext,
						operation: "create issue category",
						cause: `Duplicate category name: ${trimmedName}`,
					},
				);
			}

			await trans.insert(issueCategories).values({
				...data,
				name: trimmedName,
			});
		});
	}

	override async update(
		id: string,
		data: IssueCategoryUpdateBody,
		user: AppUser,
	): Promise<IssueCategory> {
		user.ensureAdmin({
			operation: "update issue category",
			user: user.errorContext,
		});
		return await super.update(id, data, user);
	}

	override async delete(id: string, user: AppUser): Promise<DeleteResponse> {
		user.ensureAdmin({
			operation: "delete issue category",
			user: user.errorContext,
		});
		return await super.delete(id, user);
	}

	override async updateImpl(
		id: string,
		data: IssueCategoryUpdateBody,
		user: AuthUser,
	): Promise<void> {
		user.ensureAdmin({
			operation: "update issue category",
			user: user.errorContext,
		});

		if (data.name === undefined) {
			throw BadRequestError("Category name is required", {
				user: user.errorContext,
				operation: "update issue category",
				cause: "Missing category name in update payload",
			});
		}

		const trimmedName = data.name.trim();
		if (trimmedName.length < 2) {
			throw BadRequestError("Category name must be at least 2 characters long", {
				user: user.errorContext,
				operation: "update issue category",
				cause: "Category name is empty or too short after trimming",
			});
		}

		await db.transaction(async (trans) => {
			const existing = await trans
				.select({ id: issueCategories.id })
				.from(issueCategories)
				.where(
					and(
						eq(sql`lower(${issueCategories.name})`, trimmedName.toLowerCase()),
						ne(issueCategories.id, id),
					),
				)
				.limit(1);

			if (existing.length > 0) {
				throw ConflictError(
					`The issue category with the name "${trimmedName}" already exists`,
					{
						user: user.errorContext,
						operation: "update issue category",
						cause: `Duplicate category name: ${trimmedName}`,
					},
				);
			}

			await trans
				.update(issueCategories)
				.set({
					name: trimmedName,
					updatedAt: new Date(),
				})
				.where(eq(issueCategories.id, id));
		});
	}

	override async deleteImpl(id: string, user: AuthUser): Promise<void> {
		user.ensureAdmin({
			operation: "delete issue category",
			user: user.errorContext,
		});

		await db.transaction(async (trans) => {
			const [issueStats] = await trans
				.select({
					total: count(issues.id),
					active: sql`count(${issues.id}) filter (where ${eq(issues.isDeleted, false)})`.mapWith(
						Number,
					),
					deleted:
						sql`count(${issues.id}) filter (where ${eq(issues.isDeleted, true)})`.mapWith(
							Number,
						),
				})
				.from(issues)
				.where(eq(issues.categoryId, id));

			const totalAttached = Number(issueStats?.total ?? 0);
			const activeAttached = Number(issueStats?.active ?? 0);
			const deletedAttached = Number(issueStats?.deleted ?? 0);

			if (totalAttached > 0) {
				let detail: string;
				if (activeAttached > 0 && deletedAttached > 0) {
					detail = `${totalAttached} issue(s) (${activeAttached} active and ${deletedAttached} archived)`;
				} else if (deletedAttached > 0) {
					detail = `${deletedAttached} archived issue(s)`;
				} else {
					detail = `${activeAttached} issue(s)`;
				}

				throw ConflictError(
					`Cannot delete this category because ${detail} are still attached to it.`,
					{
						user: user.errorContext,
						operation: "delete issue category",
						cause: `Category ${id} has ${totalAttached} attached issue(s) (active=${activeAttached}, deleted=${deletedAttached})`,
					},
				);
			}

			await trans.delete(issueCategories).where(eq(issueCategories.id, id));
		});
	}

	override async selectByIdImpl(
		id: string,
		_user: AppUser,
		_baseConditions?: SqlQuery[],
	): Promise<IssueCategoryDetails | undefined> {
		// Single round trip; all counting happens in SQL with FILTER aggregates
		// excluding soft-deleted issues via the leftJoin condition.
		const [row] = await db
			.select({
				id: issueCategories.id,
				name: issueCategories.name,
				createdAt: issueCategories.createdAt,
				updatedAt: issueCategories.updatedAt,
				// Plain SQL-standard aggregates (FILTER works on Postgres and SQLite >= 3.30);
				// mapWith(Number) normalises Postgres bigint-as-string to a number.
				totalIssues: count(issues.id),
				solvedIssues:
					sql`count(${issues.id}) filter (where ${issues.status} = 'resolved')`.mapWith(
						Number,
					),
				pendingIssues:
					sql`count(${issues.id}) filter (where ${issues.status} <> 'resolved')`.mapWith(
						Number,
					),
				totalMunicipalities: sql`count(distinct ${issues.municipalityId})`.mapWith(Number),
			})
			.from(issueCategories)
			.leftJoin(
				issues,
				and(eq(issues.categoryId, issueCategories.id), eq(issues.isDeleted, false)),
			)
			.where(eq(issueCategories.id, id))
			.groupBy(issueCategories.id);

		return row;
	}

	override async search(
		filters: IssueCategorySearchFilter,
		_user: AppUser,
		baseConditions?: SqlQuery[],
	): Promise<IssueCategorySearchResult> {
		const dbFilters = this.buildDbFilters(filters);

		const [res, count] = await Promise.all([
			db.query.issueCategories.findMany({
				...dbFilters,
			}),
			db.$count(issueCategories, dbFilters.where),
		]);

		const pagination = this.getMeta(filters, count);

		return {
			data: res,
			meta: pagination,
		};
	}
}

export const CategoryService = new _CategoryService();
