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
import { and, count, eq, sql } from "drizzle-orm";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { BadRequestError } from "@/error_handler";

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

	override updateImpl(
		_id: string,
		_data: IssueCategoryUpdateBody,
		_user: AuthUser,
	): Promise<void> {
		throw BadRequestError("The issue category cannot be updated once created.");
	}

	override deleteImpl(_id: string, _user: AuthUser): Promise<void> {
		throw BadRequestError("The issue category cannot be deleted, it is linked to issues.");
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
