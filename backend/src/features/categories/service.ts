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
import { count, eq, sql } from "drizzle-orm";

import type { AuthUser } from "@/auth/user_class";
import { BadRequestError, DatabaseError } from "@/error_handler";

import { BaseService, type SqlQuery } from "../base_service";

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

	override async insertImpl(_data: IssueCategoryInsertBody, _user: AuthUser): Promise<string> {
		return await db.transaction(async (trans) => {
			const existing = await db
				.select()
				.from(issueCategories)
				.where(eq(issueCategories.name, _data.name));

			if (!existing || existing.length > 0) {
				throw BadRequestError(
					`The issue category with the name,  ${_data.name} already exists`,
				);
			}

			const id = await trans.insert(issueCategories).values(_data).returning({
				id: issueCategories.id,
			});

			if (!id || !id[0]) {
				throw DatabaseError(
					`The issue category with the name,  ${_data.name} could not be inserted`,
				);
			}

			return id[0].id;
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
		_id: string,
		_user: AuthUser,
		_baseConditions?: SqlQuery[],
	): Promise<IssueCategoryDetails | undefined> {
		// Single round trip; all counting happens in Postgres (no rows are loaded/decoded
		// just to take their length). Issue counts use one pass with FILTER aggregates,
		// municipalities are counted with an index-friendly spatial EXISTS-style join.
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
				totalMunicipalities:
					sql`count(distinct ${issues.municipalityId}) from ${issues} where ${issues.categoryId} = ${issueCategories.id}`.mapWith(
						Number,
					),
			})
			.from(issueCategories)
			.leftJoin(issues, eq(issues.categoryId, issueCategories.id))
			.where(eq(issueCategories.id, _id))
			.groupBy(issueCategories.id);

		return row;
	}

	override async search(
		filters: IssueCategorySearchFilter,
		user: AuthUser,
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
