import { paginationRequestProperties } from "@database/typebox_types/utility_types";
import type { SchemaOptions, TNumber, TObject, TOptional, TString } from "@sinclair/typebox";
import type { AnyColumn, SQL } from "drizzle-orm";
import { t } from "elysia";
import type { NonEmptyArray, TUnionEnum } from "elysia/type-system/types";

// Use a stricter local alias that satisfies both sides
export type EnumValue = string | number; // matches TypeBox's TEnumValue exactly
export type EnumProps = NonEmptyArray<EnumValue> | Readonly<NonEmptyArray<EnumValue>>;

export interface MakeFilterProperties<TSort extends EnumProps, TFilter extends EnumProps> {
	itemName: string;
	searchFields: TUnionEnum<TFilter>;
	sortFields: TUnionEnum<TSort>;

	queryExamples?: string[];
}

export interface UnionEnumOptions<T extends EnumProps> extends SchemaOptions {
	default?: T[number];
	examples?: T[number][];
}

export function makeUnionEnum<const T extends EnumProps>(
	values: T,
	options?: UnionEnumOptions<T>,
): TUnionEnum<T> {
	return t.UnionEnum(values, {
		examples: values,
		...options,
	});
}

const possibleSortDirections = ["ascending", "descending"] as const;
export type PossibleSortDirection = (typeof possibleSortDirections)[number];

export const sortDirectionSchema = makeUnionEnum(possibleSortDirections, {
	description: "The direction to sort the result by, either ascending or descending",
});

export function makeSortFilterSchema<
	const TSort extends EnumProps,
	const TFilter extends EnumProps,
>(props: MakeFilterProperties<TSort, TFilter>) {
	return t.Object({
		searchQuery: t.Optional(
			t.String({
				description: `The query to search ${props.itemName}`,
				examples: props.queryExamples,
			}),
		),

		searchField: t.Optional(props.searchFields),
		orderByField: t.Optional(props.sortFields),
		orderByDirection: t.Optional(sortDirectionSchema),

		...paginationRequestProperties,
	});
}

export type BaseSearchFilterTSchema<TSort extends EnumProps, TFilter extends EnumProps> = TObject<{
	page: TNumber;
	limit: TNumber;
	searchQuery: TOptional<TString>;
	searchField: TOptional<TUnionEnum<TFilter>>;
	orderByField: TOptional<TUnionEnum<TSort>>;
	orderByDirection: TOptional<TUnionEnum<readonly ["ascending", "descending"]>>;
}>;

export type BaseSearchFilter = {
	page: number;
	limit: number;
	searchQuery?: string | undefined;
	searchField?: string | undefined;
	orderByField?: string | undefined;
	orderByDirection?: PossibleSortDirection | undefined;
};

/**
 * The main filter for the db queries
 *
 * No matter what given, all the filters are at the end converted to this format
 *
 * ### Feature
 *
 * - this interface is directly `spreadable` in the drizzle query,
 * - so it enhances the DX a huge bit
 *
 * @example
 * const filters = this.buildFilters(searchFilters);
 *
 * const results = await db.query.destinations.findMany({
 *		columns: minimalSelectDestinationsColumns,
 *		extras: {
 *			likes: destinationLikesSubquery,
 *			isLiked: mineDestinationLikeStatusSubQuery(user?.id),
 *		},
 *		...filters,
 *		});
 *
 *	return results;
 *
 */
export interface DbQueryFilters {
	/**
	 * The offset to query for the db,
	 */
	offset: number;
	/**
	 * THe number of the reasults to include,
	 * if the number of results is less then this limt, only that much is returned
	 *
	 */
	limit: number;

	/**
	 * The final condition to be included in the drizzle query,
	 * it is to be used in the `where` clause of the drizzle query,
	 *
	 * this is the condition of the final search
	 */
	where: SQL | undefined;

	/**
	 * the final order by options
	 */
	orderBy: SQL | undefined;
}

export type EnumToColumnMap<T extends EnumProps> = {
	[K in T[number]]: SQL | AnyColumn;
};

/**
 * Given a `BaseSearchFilterTSchema`, auto-infers the `OrderByMap` for `orderByField`.
 *
 * Extracts `TSort` from `BaseSearchFilterTSchema<TSort, TFilter>` so you never
 * have to manually redeclare the sort-fields tuple.
 *
 * @example
 * // Instead of:
 * type MedicineOrderByMap = OrderByMap<typeof possibleMedicineSortFields>;
 *
 * // Write:
 * type MedicineOrderByMap = InferOrderByMap<typeof medicineSearchFilterSchema>;
 */
export type InferOrderByMap<T extends BaseSearchFilterTSchema<EnumProps, EnumProps>> =
	T extends BaseSearchFilterTSchema<infer TSort, infer _TFilter> ? OrderByMap<TSort> : never;

/**
 * Given a `BaseSearchFilterTSchema`, auto-infers the `FilterFieldMap` for `queryFilterField`.
 *
 * Extracts `TFilter` from `BaseSearchFilterTSchema<TSort, TFilter>` so you never
 * have to manually redeclare the filter-fields tuple.
 *
 * @example
 * // Instead of:
 * type MedicineFilterFieldMap = FilterFieldMap<typeof possibleQueryFilterFields>;
 *
 * // Write:
 * type MedicineFilterFieldMap = InferFilterFieldMap<typeof medicineSearchFilterSchema>;
 */
export type InferFilterFieldMap<T extends BaseSearchFilterTSchema<EnumProps, EnumProps>> =
	T extends BaseSearchFilterTSchema<infer _TSort, infer TFilter>
		? FilterFieldMap<TFilter>
		: never;

/**
 * Convenience bundle — infers both maps from a single schema type.
 *
 * @example
 * type MedicineMaps = InferSearchFilterMaps<typeof medicineSearchFilterSchema>;
 * // => { orderByMap: OrderByMap<...>; filterFieldMap: FilterFieldMap<...> }
 *
 * type MedicineOrderByMap    = MedicineMaps["orderByMap"];
 * type MedicineFilterFieldMap = MedicineMaps["filterFieldMap"];
 */
export type InferSearchFilterMaps<T extends BaseSearchFilterTSchema<EnumProps, EnumProps>> = {
	orderByMap: InferOrderByMap<T>;
	filterFieldMap: InferFilterFieldMap<T>;
};

/**
 * The order by map for the given fields,
 * it means the map to transform the string to the db columns of drizzle nicely,
 */
export type OrderByMap<T extends EnumProps> = EnumToColumnMap<T>;

export type FilterFieldMap<T extends EnumProps> = EnumToColumnMap<T>;

export type EnumToSearchQueryMap<T extends EnumProps> = {
	[K in T[number]]: SQL | undefined; // undefined in case where there is no query
};

export type InferSearchFieldMap<T extends BaseSearchFilterTSchema<EnumProps, EnumProps>> =
	T extends BaseSearchFilterTSchema<infer _TSort, infer TFilter>
		? EnumToSearchQueryMap<TFilter>
		: never;
