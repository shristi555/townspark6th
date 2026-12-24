import { db } from "@orm/client";
import { cleanSearchQuery, type AnyTable } from "@orm/core";
import type {
	BaseSearchFilter,
	BaseSearchFilterTSchema,
	DbQueryFilters,
	InferOrderByMap,
	InferSearchFieldMap,
} from "@schemas/search_filters";
import type {
	BasePaginatedData,
	BaseSelectFields,
	DeleteResponse,
	PaginationMeta,
	TstzRange,
} from "@schemas/utility_types";
import {
	and,
	asc,
	desc,
	eq,
	getTableName,
	gte,
	lte,
	or,
	sql,
	type AnyColumn,
	type SQL,
} from "drizzle-orm";
import type { ContentType } from "elysia/types";

import type { AppUser, AuthUser } from "@/auth/user_class";
import {
	DatabaseError,
	InternalServerError,
	NotFoundError,
	type CallerErrorContext,
} from "@/error_handler";
import { PrivateImageStorageService } from "@/storage";

export type SqlQuery = SQL | undefined;

export type InsertPrepare<T> = T & {
	id: string;
	createdAt: Date;
	updatedAt: Date;
};

export type BaseTable = AnyTable & {
	id: AnyColumn;
	createdAt: AnyColumn;
	updatedAt: AnyColumn;
};

export async function checkIdExists<T extends BaseTable>(table: T, id: string): Promise<boolean> {
	const [row] = await db
		.select({ _: sql`1` })
		.from(table)
		.where(eq(table.id, id))
		.limit(1);

	return row !== undefined;
}

/**
 * Emits a `"table_or_alias"."column"` SQL identifier that Drizzle's relational
 * `extras` compiler (`mapColumnsInAliasedSQLToAlias` / `isSingleTable`) will not
 * rewrite or strip. Works with both real table columns and `extras: (fields) => ...`
 * aliased columns across SQLite and PostgreSQL.
 */
export function qualifiedCol(column: AnyColumn): SQL {
	return sql`${sql.identifier(getTableName(column.table))}.${sql.identifier(column.name)}`;
}

export abstract class BaseService<
	TInsert,
	TUpdate,
	TSelect extends BaseSelectFields,
	TDetails extends TSelect,
	TSearchResult extends BasePaginatedData,
	TSearchFilterTSchema extends BaseSearchFilterTSchema,
	TSearchFilter extends BaseSearchFilter,
> extends PrivateImageStorageService {
	constructor(
		protected readonly collectionName: string,
		protected readonly searchFilterSchema: TSearchFilterTSchema,
	) {
		super(collectionName);
	}

	abstract get table(): BaseTable;

	/**
	 * Default parse method is json
	 * override this to change the body parse method
	 * will be used in the routes for update and insert method parse mode and open api
	 */
	get bodyParseMethod(): ContentType {
		return "application/json";
	}

	prepareInsert(data: TInsert): InsertPrepare<TInsert> {
		return {
			...data,
			id: Bun.randomUUIDv7(),
			createdAt: new Date(),
			updatedAt: new Date(),
		};
	}

	abstract insertImpl(data: InsertPrepare<TInsert>, user: AuthUser): Promise<void>;
	abstract updateImpl(id: string, data: TUpdate, user: AuthUser): Promise<void>;
	abstract deleteImpl(id: string, user: AuthUser): Promise<void>;

	abstract selectByIdImpl(
		id: string,
		user: AppUser,
		baseConditions?: SqlQuery[],
	): Promise<TDetails | undefined>;

	abstract search(
		filters: TSearchFilter,
		user: AppUser,
		baseConditions?: SqlQuery[],
	): Promise<TSearchResult>;

	async insert(data: TInsert, user: AppUser): Promise<TSelect> {
		user.ensureLoggedIn({
			cause: "User must be logged in to perform insert operation",
		});

		const preparedData = this.prepareInsert(data);

		// perform the insert operation
		await this.insertImpl(preparedData, user);

		// return the inserted item
		const insertedItem = await this.selectByIdImpl(preparedData.id, user);
		if (!insertedItem) {
			throw DatabaseError("Inserted item not found", {
				user: user.errorContext,
				cause: "Inserted item not found after insert operation",
				operation: "Database insert operation",
			});
		}
		return insertedItem;
	}

	async ensureExists(id: string, errorCtx: CallerErrorContext) {
		const exists = await checkIdExists(this.table, id);
		if (!exists) {
			throw NotFoundError(
				`The ${this.collectionName} with ${id} not does not exists`,
				errorCtx,
			);
		}
	}

	async update(id: string, data: TUpdate, user: AppUser): Promise<TSelect> {
		user.ensureLoggedIn();

		await this.ensureExists(id, {
			operation: `update ${this.collectionName}`,
			user: user.errorContext,
		});

		// perform the update operation
		await this.updateImpl(id, data, user);

		// return the updated item
		const selectedItem = await this.selectByIdImpl(id, user);
		if (!selectedItem) {
			throw InternalServerError("Updated item not found", {
				user: user.errorContext,
				cause: "Updated item not found after update operation",
				operation: "Database update operation",
			});
		}
		return selectedItem;
	}

	async selectById(id: string, user: AppUser): Promise<TDetails> {
		const selectedItem = await this.selectByIdImpl(id, user);
		if (!selectedItem) {
			throw NotFoundError("The item you are trying to fetch does not exist", {
				user: user.errorContext,
				cause: "Item not found in the database",
				operation: "Database select operation",
			});
		}
		return selectedItem;
	}

	protected buildTimeRangeCondition(column: AnyColumn, timeRange?: TstzRange | null): SqlQuery {
		if (!timeRange) return undefined;
		return and(gte(column, timeRange.start), lte(column, timeRange.end));
	}

	async delete(id: string, user: AppUser): Promise<DeleteResponse> {
		user.ensureLoggedIn();

		const exists = await this.ensureExists(id, {
			user: user.errorContext,
			cause: "Item not found in the database",
			operation: "Database delete operation",
		});

		await this.deleteImpl(id, user);

		return { success: true, message: `${this.collectionName} deleted successfully` };
	}

	getMeta(filters: TSearchFilter, totalItems: number): PaginationMeta {
		let totalPages = Math.ceil(totalItems / filters.limit);

		if (totalPages === 0) {
			totalPages = 1;
		}

		if (filters.page > totalPages) {
			filters.page = totalPages;
		}

		return {
			limit: filters.limit,
			page: filters.page,
			totalItems: totalItems,
			totalPages,
			hasNextPage: filters.page < totalPages,
			hasPreviousPage: filters.page > 1,
		};
	}

	abstract getSearchMap(query: string): InferSearchFieldMap<TSearchFilterTSchema>;
	abstract get orderFieldMap(): InferOrderByMap<TSearchFilterTSchema>;

	private getOrderBy(filters: TSearchFilter): SQL {
		const { orderByDirection } = filters;
		const orderMap = this.orderFieldMap;

		const finalOrderField = filters.SortField as keyof typeof orderMap;
		const targetColumn = orderMap[finalOrderField] ?? this.table.createdAt;

		return orderByDirection === "descending" ? desc(targetColumn) : asc(targetColumn);
	}

	protected buildDbFilters(
		filters: TSearchFilter,
		baseConditions: SqlQuery[] = [],
	): DbQueryFilters {
		const searchQuery = this.getSearchQuery(filters);
		const whereCondition = and(...baseConditions, searchQuery);

		return {
			offset: (filters.page - 1) * filters.limit,
			limit: filters.limit,
			where: whereCondition,
			orderBy: this.getOrderBy(filters),
		};
	}

	private getSearchQuery(value: TSearchFilter): SqlQuery {
		const { searchQuery, searchField } = value;

		// attaches the sql `%` to the search query for partial matching
		const cleanString = cleanSearchQuery(searchQuery ?? "");
		if (!cleanString) return undefined;

		const queryMap = this.getSearchMap(cleanString);

		// If a specific valid filter type is provided, use only that.
		if (searchField && searchField in queryMap) {
			return queryMap[searchField];
		}

		// If no filter type is provided (or it was invalid), do an OR query across all available types.
		const allQueries = Object.values(queryMap) as SqlQuery[];
		const validQueries = allQueries.filter((q): q is SQL => q !== undefined);

		if (validQueries.length === 0) return undefined;
		if (validQueries.length === 1) return validQueries[0];

		return or(...validQueries);
	}
	unCleanSearchQuery(query?: string): string | undefined {
		if (!query) return undefined;
		return query.replace(/^%|%$/g, "");
	}
}
