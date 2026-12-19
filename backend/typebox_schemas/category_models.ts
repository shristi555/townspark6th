import Elysia, { t } from "elysia";

import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	buildUpdateSchema,
	numericValue,
	withPagination,
	type Infer,
} from "./utility_types";

const baseCategorySchema = t.Object({
	name: t.String({
		maxLength: 100,
		description: "The name of the category",
		examples: ["Plothole"],
	}),
});

export const issueCategoryInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		...baseCategorySchema.properties,
	},
	{
		$id: "IssueCategoryInsertBody",
		description: "The payload to give when creating a new issue category",
	},
);
export type IssueCategoryInsertBody = Infer<typeof issueCategoryInsertSchema>;

export const issueCategoryUpdateSchema = buildUpdateSchema(issueCategoryInsertSchema);
export type IssueCategoryUpdateBody = Infer<typeof issueCategoryUpdateSchema>;

export const issueCategorySchema = t.Object(
	{
		...baseSelectSchemaProperties,
		...baseCategorySchema.properties,
	},
	{ $id: "IssueCategory", description: "An issue category" },
);
export type IssueCategory = Infer<typeof issueCategorySchema>;

export const issueCategorySearchResultSchema = withPagination(issueCategorySchema);
export type IssueCategorySearchResult = Infer<typeof issueCategorySearchResultSchema>;

export const issueCategoryDetailsSchema = t.Object(
	{
	...issueCategorySchema.properties,

	totalIssues: numericValue({
		description: "The total number of issues belonging to this category",
	}),

	solvedIssues: numericValue({
		description: "The total number of issues belonging to this category that have been solved",
	}),

	pendingIssues: numericValue({
		description: "The total number of issues belonging to this category that are pending",
	}),

	totalMunicipalities: numericValue({
		description:
			"The total number of municipalities that have issues belonging to this category",
	}),
	},
	{ $id: "IssueCategoryDetails", description: "An issue category with its statistics" },
);

export type IssueCategoryDetails = Infer<typeof issueCategoryDetailsSchema>;

export const categoryElysiaModels = new Elysia({
	name: "category-models",
}).model({
	IssueCategoryInsertBody: issueCategoryInsertSchema,
	IssueCategoryUpdateBody: issueCategoryUpdateSchema,
	IssueCategory: issueCategorySchema,
	IssueCategorySearchResult: issueCategorySearchResultSchema,
	IssueCategoryDetails: issueCategoryDetailsSchema,
});
