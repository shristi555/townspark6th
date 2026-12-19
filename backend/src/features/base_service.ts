import { cleanSearchQuery } from "@orm/core";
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
import { type AnyColumn, type SQL, and, asc, desc, gte, lte, or } from "drizzle-orm";
import type { ContentType } from "elysia/types";

import type { AppUser, AuthUser } from "@/auth/user_class";
import { DatabaseError, InternalServerError, NotFoundError } from "@/error_handler";
import { PrivateImageStorageService } from "@/storage";

export type SqlQuery = SQL | undefined;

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

	/**
	 * Default parse method is json
	 * override this to change the body parse method
	 * will be used in the routes for update and insert method parse mode and open api
	 */
	get bodyParseMethod(): ContentType {
		return "application/json";
	}

	abstract insertImpl(data: TInsert, user: AuthUser): Promise<string>;
	abstract updateImpl(id: string, data: TUpdate, user: AuthUser): Promise<void>;
	abstract deleteImpl(id: string, user: AuthUser): Promise<void>;

	abstract selectByIdImpl(
		id: string,
		user: AuthUser,
		baseConditions?: SqlQuery[],
	): Promise<TDetails | undefined>;

	abstract search(
		filters: TSearchFilter,
		user: AuthUser,
		baseConditions?: SqlQuery[],
	): Promise<TSearchResult>;

	async insert(data: TInsert, user: AppUser): Promise<TSelect> {
		user.ensureLoggedIn({
			cause: "User must be logged in to perform insert operation",
		});

		// perform the insert operation
		const insertedId = await this.insertImpl(data, user);

		// return the inserted item
		const insertedItem = await this.selectByIdImpl(insertedId, user);
		if (!insertedItem) {
			throw DatabaseError("Inserted item not found", {
				user: user.errorContext,
				cause: "Inserted item not found after insert operation",
				operation: "Database insert operation",
			});
		}
		return insertedItem;
	}

	async update(id: string, data: TUpdate, user: AppUser): Promise<TSelect> {
		user.ensureLoggedIn();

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
		user.ensureLoggedIn();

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

		const existing = await this.selectByIdImpl(id, user);
		if (!existing) {
			throw NotFoundError("The item you are trying to delete does not exist", {
				user: user.errorContext,
				cause: "Item not found in the database",
				operation: "Database delete operation",
			});
		}

		// perform the delete operation
		await this.deleteImpl(existing.id, user);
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

		const fallbackField = Object.keys(orderMap)[0];

		const finalOrderField = (filters.orderByField ?? fallbackField) as keyof typeof orderMap;

		const targetColumn = finalOrderField ? orderMap[finalOrderField] : undefined;
		if (!targetColumn) {
			throw DatabaseError(`Invalid orderByField: ${String(finalOrderField)}`, {
				cause: `The orderByField "${String(finalOrderField)}" is not a valid field for ordering in the ${this.collectionName} collection.`,
			});
		}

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
