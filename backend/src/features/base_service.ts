import {
	type LikeablePair,
	getExtraLikesFields,
	getLikeCountSql,
	toggleEntityLike,
} from "@database/core";
import { db } from "@database/db";
import type {
	BaseSearchFilter,
	BaseSearchFilterTSchema,
	DbQueryFilters,
	EnumProps,
	InferOrderByMap,
	InferSearchFieldMap,
} from "@database/search_filters/search_filter_builder";
import type {
	BaseAdminProvidedInsert,
	BaseAdminProvidedSelect,
	BaseAdminProvidedSelectAll,
	BaseAdminProvidedUpdate,
	BaseInsert,
	BaseSelect,
	BaseSelectAll,
	BaseSelectAllLikableItem,
	BaseSelectLikableItem,
	BaseUpdate,
} from "@database/typebox_types/base_models";
import type {
	AdminApplicationReview,
	AdminApplicationReviewResponse,
	DeleteResponse,
	PaginationMeta,
	ToggleLikeResponse,
} from "@database/typebox_types/utility_types";
import {
	DatabaseError,
	InternalServerError,
	NotFoundError,
	ServiceNotImplementedError,
} from "@error";
import { type AnyColumn, type SQL, and, asc, desc, ilike, or } from "drizzle-orm";

import type { AdminUser, AppUser, AuthUser } from "@/auth/user_class";

export abstract class CrudService<
	TInsert extends BaseInsert,
	TUpdate extends BaseUpdate,
	TSelect extends BaseSelect,
	TSelectAll extends BaseSelectAll,
	TSearchFilterSchema extends BaseSearchFilterTSchema<EnumProps, EnumProps>,
	TSearchFilters extends BaseSearchFilter,
	TSelfSelect extends BaseSelect, // schema where private info is also included
> {
	/**
	 * The single item has no page data hence falls to default one
	 */
	protected singleItemPageMeta: PaginationMeta = {
		limit: 1,
		page: 1,
		totalPages: 1,
		hasNextPage: false,
		hasPreviousPage: false,
		totalItems: 1,
	};

	/**
	 * the main implementation to be made by the child,
	 * it will be used by the main insert method to perform the full operation,
	 *
	 * dont include the user validation or, select logic, it is handled by the main insert method
	 *
	 * @param data the data to be inserted
	 * @param user the user who is performing the operation
	 *
	 * @returns the id of the inserted item
	 */
	abstract insertImpl(data: TInsert, user: AuthUser): Promise<string>;
	abstract updateImpl(id: string, data: TUpdate, user: AuthUser): Promise<void>;
	abstract deleteImpl(id: string, user: AuthUser): Promise<DeleteResponse>;

	abstract selectByIdImpl(id: string, user: AppUser): Promise<TSelect | undefined>;
	abstract selectAll(filters: TSearchFilters, user: AppUser): Promise<TSelectAll>;

	/**
	 *
	 * @param user the user requesting
	 */
	async selfSelectImpl(user: AuthUser): Promise<TSelfSelect | undefined> {
		throw ServiceNotImplementedError("Self select operation is not supported yet");
	}
	async selfSelect(user: AuthUser): Promise<TSelfSelect> {
		user.ensureLoggedIn();

		const self = await this.selfSelectImpl(user);
		if (!self) {
			throw NotFoundError("You have not applied for this service yet");
		}
		return self;
	}

	// abstract selfSelectAll(user: AuthUser): Promise<TSelfSelect[]>;

	abstract get orderFieldMap(): InferOrderByMap<TSearchFilterSchema>;
	abstract get defaultOrderField(): AnyColumn | SQL;

	async selectById(id: string, user: AppUser): Promise<TSelect> {
		const item = await this.selectByIdImpl(id, user);
		if (!item) {
			throw NotFoundError("The item you are trying to fetch does not exist");
		}
		return item;
	}
	/**
	 * same as delete but this is not just delete,
	 * think of it as ban or remove from platform,
	 *
	 * ### Note
	 * - must provide a reason for the deletion, this is required for audit purposes
	 * - reason helps user to know why and take notes accordingly
	 *
	 * It throws ServiceUnavailableError if the method is not implemented by the child class
	 *
	 * @param id the id of the item to be deleted
	 * @param user the user who is performing the operation (must be an admin user)
	 * @param reason the reason for the deletion, this is required for audit purposes
	 */
	async adminDelete(id: string, user: AdminUser, reason: string): Promise<DeleteResponse> {
		throw ServiceNotImplementedError("Admin delete operation is not supported yet");
	}

	// abstract get filterFieldMap(): InferFilterFieldMap<TSearchFilterSchema>;

	async insert(data: TInsert, user: AppUser): Promise<TSelect> {
		user.ensureLoggedIn();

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
				user: {
					id: user.id,
					email: user.user.email,
					role: user.user.role,
				},
				cause: "Updated item not found after update operation",
				operation: "Database update operation",
			});
		}
		return selectedItem;
	}

	async delete(id: string, user: AppUser): Promise<DeleteResponse> {
		user.ensureLoggedIn();

		const existing = await this.selectByIdImpl(id, user);
		if (!existing) {
			throw NotFoundError("The item you are trying to delete does not exist");
		}

		// perform the delete operation
		const deleted = await this.deleteImpl(existing.id, user);

		// return the deleted status
		return deleted;
	}

	getMeta(filters: TSearchFilters, totalItems: number): PaginationMeta {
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

	/**
	 * Maps the specific search fields to Drizzle SQL conditions.
	 *
	 * @param query the cleaned query string (e.g., "%john%")
	 * @returns A strongly typed map of all available search conditions
	 *
	 * 	 * @example
	 *	// Usage:
	 *	const destinationSearchMap: SearchMap<DestinationsSearchFilters> = {
	 *		name: ilike(destinationTable.name, this.cleanQuery(query)),
	 *	}
	 *
	 *
	 */
	abstract getSearchMap(query: string): InferSearchFieldMap<TSearchFilterSchema>;

	/**
	 * Dynamically builds the search query condition based on the user's input.
	 *
	 * Logic:
	 * 1. If query is empty -> returns undefined (no search applied).
	 * 2. If query exists but `filterBy` is missing -> searches ALL available fields using OR.
	 * 3. If query and `filterBy` exist -> searches only that specific field.
	 *
	 * @param value - the value for the filter from the query,  includes the `query` and `filterBy` fields
	 *
	 */
	private getSearchQuery(value: TSearchFilters): SQL | undefined {
		const { searchQuery, searchField: queryFilterField } = value;

		const cleanString = this.cleanQuery(searchQuery);

		// If the query is null or empty, there is nothing to search for.
		if (!cleanString) return undefined;

		const queryMap = this.getSearchMap(cleanString);

		// If a specific valid filter type is provided, use only that.
		if (queryFilterField && queryFilterField in queryMap) {
			return queryMap[queryFilterField as keyof typeof queryMap];
		}

		// If no filter type is provided (or it was invalid), do an OR query across all available types.
		const allQueries = Object.values(queryMap) as (SQL | undefined)[];
		const validQueries = allQueries.filter((q): q is SQL => q !== undefined);

		if (validQueries.length === 0) return undefined;
		if (validQueries.length === 1) return validQueries[0];

		return or(...validQueries);
	}

	/**
	 * Dynamically builds the order by clause.
	 * Applies Drizzle's asc() or desc() wrappers based on the user's requested orderType.
	 *
	 * @param options - the options for the order by, includes the `orderBy` and `orderType` fields
	 */
	private getOrderBy(filters: TSearchFilters): SQL {
		const { orderByDirection, orderByField } = filters;
		const orderMap = this.orderFieldMap;
		const targetColumn = orderMap[orderByField as keyof typeof orderMap];

		const safeTargetColumn = targetColumn ?? this.defaultOrderField;
		return orderByDirection === "descending" ? desc(safeTargetColumn) : asc(safeTargetColumn);
	}

	/**
	 * Returns the base conditions for the search.
	 *
	 * they are the must included section of the query,
	 *
	 * ## Note
	 *
	 * - this method was added very after the other service were implemented,
	 * - other service may have defined the base conditions inside the search method itself
	 * - this is perfectly valid,
	 * - but it is recommended to use this method to define the base conditions, as it is more clean and readable
	 */
	getBaseConditions(): (SQL | undefined)[] {
		return [];
	}

	getConditions(otherConditions: (SQL | undefined)[] = []): (SQL | undefined)[] {
		return [...this.getBaseConditions(), ...otherConditions];
	}

	/**
	 * builds a condition for the given query or filters,
	 *
	 * filters can have a base condition,
	 *
	 * ## What are base conditions ?
	 *
	 * - When we search some items, we always need some condition to be true, regardless of anything
	 * for example,  when searching for the `packages`, we must have baseCondition of `package must be active`
	 *
	 * if not given then the base conditon it wont be included simple,
	 *
	 *
	 * @param filters the filters to use when searching
	 * @param baseConditions `the main condition to be always included`
	 *
	 * @returns the search releted filters,
	 *
	 * > note this will return only those fields that is releted to search, `it will not return the limit and offset or order by`
	 */

	private _buildSearchFilters(
		filters: TSearchFilters,
		baseConditions: (SQL | undefined)[],
	): SQL | undefined {
		// attach the base conditions from method too,
		const _conditions = this.getConditions(baseConditions);

		const searchQuery = this.getSearchQuery(filters);

		return and(..._conditions, searchQuery);
	}

	/**
	 * returns the filters for the query,
	 *
	 * this method must be called by the `baseSearchFilters` method,
	 * and the  final condition must be attached to this method's return value
	 *
	 * @param filters the base filters used
	 * @param baseConditions `the default condition that must be included`
	 *
	 * @returns {Filters} the filters with the `limit` and `offset` attached
	 */
	protected buildFilters(
		filters: TSearchFilters,
		baseConditions: (SQL | undefined)[] = [],
	): DbQueryFilters {
		return {
			offset: (filters.page - 1) * filters.limit,
			limit: filters.limit,
			where: this._buildSearchFilters(filters, baseConditions),
			orderBy: this.getOrderBy(filters),
		};
	}

	/**
	 * Helper function to clean and format the search query for ILIKE/LIKE operations.
	 *
	 * @param query the query to clean
	 * @returns {string | undefined} the cleaned querycondition
	 */
	protected cleanQuery(query?: string): string | undefined {
		const cleaned = query?.trim().toLowerCase().replace(/\s+/g, " ");
		if (!cleaned) return undefined;
		return `%${cleaned}%`;
	}

	protected ilikeQuery(column: AnyColumn, query: string): SQL | undefined {
		const cleanQuery = this.cleanQuery(query);

		if (!cleanQuery) {
			return undefined;
		}

		return ilike(column, cleanQuery);
	}
}

export abstract class LikeableEntityService<
	TInsert extends BaseInsert,
	TUpdate extends BaseUpdate,
	TSelect extends BaseSelectLikableItem,
	TSelectAll extends BaseSelectAllLikableItem,
	TSearchFilterSchema extends BaseSearchFilterTSchema<EnumProps, EnumProps>,
	TSearchFilters extends BaseSearchFilter,
	TselfSelect extends BaseSelect, // schema where private info is also included
> extends CrudService<
	TInsert,
	TUpdate,
	TSelect,
	TSelectAll,
	TSearchFilterSchema,
	TSearchFilters,
	TselfSelect
> {
	constructor(protected likeablePair: LikeablePair) {
		super();
	}

	getExtraQueryFields(user: AppUser) {
		return getExtraLikesFields(this.likeablePair, user.id);
	}

	get likesCountSql(): SQL<number> {
		return getLikeCountSql(this.likeablePair);
	}

	/**
	 * toggles the like status of the entity for the given user.
	 *
	 * @param id the id of the enity
	 * @param user the user performing the operation
	 */
	async toggleLike(id: string, user: AuthUser): Promise<ToggleLikeResponse> {
		const result = await toggleEntityLike(db, this.likeablePair, id, user.id); // auto handles everything including dialect internally

		if (!result) {
			throw NotFoundError("The item you are trying to like does not exist");
		}

		return result;
	}
}

/**
 * Applyable service is a service where the user have to give application to review to join this service
 */
export abstract class ApplyableService<
	TInsert extends BaseInsert,
	TUpdate extends BaseUpdate,
	TSelect extends BaseSelect,
	TSelectAll extends BaseSelectAll,
	TSearchFilterSchema extends BaseSearchFilterTSchema<EnumProps, EnumProps>,
	TSearchFilters extends BaseSearchFilter,
	TSelfSelect extends TSelect, // schema where private info is also included
> extends CrudService<
	TInsert,
	TUpdate,
	TSelect,
	TSelectAll,
	TSearchFilterSchema,
	TSearchFilters,
	TSelfSelect
> {
	// for applyable we must return self select schema
	// as it has private infos too
	override async insert(data: TInsert, user: AppUser): Promise<TSelfSelect> {
		user.ensureLoggedIn();

		// perform the insert operation
		await this.insertImpl(data, user);

		// return the inserted item
		const insertedItem = await this.selfSelect(user);
		if (!insertedItem) {
			throw InternalServerError("Inserted Application not found for the user", {
				user: {
					id: user.id,
					email: user.user.email,
					role: user.user.role,
				},
				cause: "Inserted item not found after insert operation",
				operation: "Database insert operation",
			});
		}
		return insertedItem;
	}

	/**
	 * @param id the id of the application, Admin needs it
	 * @param user the user making request
	 */
	abstract adminSelectImpl(id: string, user: AdminUser): Promise<TSelfSelect | undefined>;

	async adminSelect(id: string, user: AdminUser): Promise<TSelfSelect> {
		user.ensureAdmin();
		const application = await this.adminSelectImpl(id, user);
		if (!application) {
			throw NotFoundError("The application you are trying to review does not exist");
		}
		return application;
	}

	abstract reviewApplication(
		id: string,
		data: AdminApplicationReview,
		user: AdminUser,
	): Promise<AdminApplicationReviewResponse>;
}

/**
 * Special side of service where the user can just view the item,
 * but it is just admin who can do the insert, update and delete operations
 *
 * It is same as the CRUD service but.
 * we just changed the user for insert, update and delete to admin only user
 */
export abstract class AdminProvidedService<
	TInsert extends BaseAdminProvidedInsert,
	TUpdate extends BaseAdminProvidedUpdate,
	TSelect extends BaseAdminProvidedSelect,
	TSelectAll extends BaseAdminProvidedSelectAll,
	TSearchFilterSchema extends BaseSearchFilterTSchema<EnumProps, EnumProps>,
	TSearchFilters extends BaseSearchFilter,
	TSelfSelect extends BaseSelect,
> extends CrudService<
	TInsert,
	TUpdate,
	TSelect,
	TSelectAll,
	TSearchFilterSchema,
	TSearchFilters,
	TSelfSelect
> {
	abstract override insertImpl(data: TInsert, user: AdminUser): Promise<string>;
	abstract override updateImpl(id: string, data: TUpdate, user: AdminUser): Promise<void>;
	abstract override deleteImpl(id: string, user: AdminUser): Promise<DeleteResponse>;

	override insert(data: TInsert, user: AdminUser): Promise<TSelect> {
		user.ensureAdmin();
		return super.insert(data, user);
	}

	override update(id: string, data: TUpdate, user: AdminUser): Promise<TSelect> {
		user.ensureAdmin();
		return super.update(id, data, user);
	}

	override delete(id: string, user: AdminUser): Promise<DeleteResponse> {
		user.ensureAdmin();
		return super.delete(id, user);
	}

	abstract getFeaturedItems(user: AppUser): Promise<TSelectAll>;
}

export abstract class AdminProvidedLikeableService<
	TInsert extends BaseAdminProvidedInsert,
	TUpdate extends BaseAdminProvidedUpdate,
	TSelect extends BaseSelectLikableItem & BaseAdminProvidedSelect,
	TSelectAll extends BaseSelectAllLikableItem & BaseAdminProvidedSelectAll,
	TSearchFilterSchema extends BaseSearchFilterTSchema<EnumProps, EnumProps>,
	TSearchFilters extends BaseSearchFilter,
	TSelfSelect extends BaseSelect,
> extends LikeableEntityService<
	TInsert,
	TUpdate,
	TSelect,
	TSelectAll,
	TSearchFilterSchema,
	TSearchFilters,
	TSelfSelect
> {
	abstract override insertImpl(data: TInsert, user: AdminUser): Promise<string>;
	abstract override updateImpl(id: string, data: TUpdate, user: AdminUser): Promise<void>;
	abstract override deleteImpl(id: string, user: AdminUser): Promise<DeleteResponse>;

	override insert(data: TInsert, user: AdminUser): Promise<TSelect> {
		user.ensureAdmin();
		return super.insert(data, user);
	}

	override update(id: string, data: TUpdate, user: AdminUser): Promise<TSelect> {
		user.ensureAdmin();
		return super.update(id, data, user);
	}

	override delete(id: string, user: AdminUser): Promise<DeleteResponse> {
		user.ensureAdmin();
		return super.delete(id, user);
	}

	abstract getFeaturedItems(user: AppUser): Promise<TSelectAll>;
}
