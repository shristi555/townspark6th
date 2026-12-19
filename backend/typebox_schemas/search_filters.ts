import type { SchemaOptions } from "@sinclair/typebox";
import type { AnyColumn, SQL } from "drizzle-orm";
import { type Static, t } from "elysia";
import type { NonEmptyArray, TUnionEnum } from "elysia/type-system/types";

import { sortDirectionSchema } from "./enums";
import {
	capitalize,
	optional,
	paginationRequestSchema,
	Ref,
	tstzRangeSchema,
} from "./utility_types";

// Use a stricter local alias that satisfies both sides
export type EnumValue = string | number; // matches TypeBox's TEnumValue exactly
export type EnumProps = NonEmptyArray<EnumValue> | Readonly<NonEmptyArray<EnumValue>>;

export interface MakeFilterProperties<TSort extends EnumProps, TFilter extends EnumProps> {
	itemName: string;
	searchFields: TUnionEnum<TFilter>;
	orderByFields: TUnionEnum<TSort>;

	queryExamples?: string[];
}

type FieldsToOmit = "examples" | "description" | "$id" | "title" | "default";
export interface UnionEnumOptions<T extends EnumProps> extends Omit<SchemaOptions, FieldsToOmit> {
	// they are auto generated, and must never be provided
	$id?: undefined;
	title?: undefined;
	description?: undefined;

	itemName: string;
	default?: T[number];
	examples?: T[number][];
}

export function buildOrderByFieldEnum<T extends EnumProps>(
	values: T,
	options: UnionEnumOptions<T>,
) {
	const itemName = capitalize(options.itemName);
	return t.UnionEnum(values, {
		examples: values,
		...options,
		description: `The field to sort the ${itemName} by, if given the result will be ordered according to this field, either ascending or descending`,
		$id: `${itemName}SortField`,
	});
}

export function buildSearchFieldEnum<T extends EnumProps>(values: T, options: UnionEnumOptions<T>) {
	const itemName = capitalize(options.itemName);
	return t.UnionEnum(values, {
		examples: values,
		description: `The field to search the ${itemName} by, if given the result will be filtered according to this field, if not given all possible fields will be searched`,
		$id: `${itemName}SearchField`,
		...options,
	});
}

export function buildSearchFilterSchema<
	const TSort extends EnumProps,
	const TFilter extends EnumProps,
>(props: MakeFilterProperties<TSort, TFilter>) {
	const itemName = capitalize(props.itemName);
	return t.Object(
		{
			searchQuery: optional(
				t.String({
					description: `The query to search ${itemName}`,
					examples: props.queryExamples,
				}),
			),

			searchField: optional(Ref(props.searchFields)),
			orderByField: optional(Ref(props.orderByFields)),
			orderByDirection: optional(Ref(sortDirectionSchema)),
			timeRange: optional(Ref(tstzRangeSchema)),

			...paginationRequestSchema.properties,
		},
		{
			$id: `${itemName}SearchFilter`,
			title: `${itemName}SearchFilter`,
			description: `The search filter for ${itemName}`,
		},
	);
}

export type _BaseSearchFilterTSchema<
	TSort extends EnumProps,
	TFilter extends EnumProps,
> = ReturnType<typeof buildSearchFilterSchema<TSort, TFilter>>;

export type BaseSearchFilterTSchema = _BaseSearchFilterTSchema<EnumProps, EnumProps>;
export type BaseSearchFilter = Static<BaseSearchFilterTSchema>;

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
export type InferOrderByMap<T extends _BaseSearchFilterTSchema<EnumProps, EnumProps>> =
	T extends _BaseSearchFilterTSchema<infer TSort, infer _TFilter> ? OrderByMap<TSort> : never;

/**
 * Given a `_BaseSearchFilterTSchema`, auto-infers the `FilterFieldMap` for `queryFilterField`.
 *
 * Extracts `TFilter` from `_BaseSearchFilterTSchema<TSort, TFilter>` so you never
 * have to manually redeclare the filter-fields tuple.
 *
 * @example
 * // Instead of:
 * type MedicineFilterFieldMap = FilterFieldMap<typeof possibleQueryFilterFields>;
 *
 * // Write:
 * type MedicineFilterFieldMap = InferFilterFieldMap<typeof medicineSearchFilterSchema>;
 */
export type InferFilterFieldMap<T extends _BaseSearchFilterTSchema<EnumProps, EnumProps>> =
	T extends _BaseSearchFilterTSchema<infer _TSort, infer TFilter>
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
export type InferSearchFilterMaps<T extends _BaseSearchFilterTSchema<EnumProps, EnumProps>> = {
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

export type InferSearchFieldMap<T extends _BaseSearchFilterTSchema<EnumProps, EnumProps>> =
	T extends _BaseSearchFilterTSchema<infer _TSort, infer TFilter>
		? EnumToSearchQueryMap<TFilter>
		: never;
