import { type Static, Elysia, t } from "elysia";

import { booleanIndicator } from "./boolean_model_utils";
import { numericValue, positiveNumericValue } from "./number_model_utils";

export const paginationRequestSchema = t.Object(
	{
		page: positiveNumericValue({
			description: "The page of the data requested",
			default: 1,
			examples: [1, 3, 5],
		}),

		limit: positiveNumericValue({
			description: "The limit of data to be returned",
			default: 20,
			examples: [23, 20, 43],
		}),
	},
	{
		$id: "PaginationRequest",
		title: "PaginationRequest",
		description:
			"The request schema for pagination, to be given when requesting paginated data or any searchable data",
	},
);

export const paginationMetaSchema = t.Object(
	{
		...paginationRequestSchema.properties,

		totalPages: numericValue({
			description: "The total pages of data available",
			default: 1,
		}),

		totalItems: numericValue({
			description: "The total items of data available in the result",
		}),
		hasPreviousPage: booleanIndicator("Weather there is previous page of  data or not"),
		hasNextPage: booleanIndicator("Weather there is next page of  data or not"),
	},
	{
		$id: "PaginationMeta",
		title: "PaginationMeta",
		description:
			"The meta schema for pagination, to be given when returning paginated data or any searchable data",
	},
);

export type PaginationMeta = Static<typeof paginationMetaSchema>;

export type BasePaginatedData = {
	data: unknown;
	meta: PaginationMeta;
};

export const paginationElysiaModels = new Elysia({
	name: "pagination-models",
})
	.model("PaginationRequest", paginationRequestSchema)
	.model("PaginationMeta", paginationMetaSchema);
