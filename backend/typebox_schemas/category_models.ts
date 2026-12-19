import { t, type Static } from "elysia";

import { buildUpdateSchema, baseInsertSchemaProperties, baseSelectSchemaProperties } from "./utility_types";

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
export type IssueCategoryInsertBody = Static<typeof issueCategoryInsertSchema>;

export const issueCategoryUpdateSchema = buildUpdateSchema(issueCategoryInsertSchema);
export type IssueCategoryUpdateBody = Static<typeof issueCategoryUpdateSchema>;

export const issueCategorySelectSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		...baseCategorySchema.properties,
	},
	{ $id: "IssueCategory", description: "An issue category" },
);
export type IssueCategory = Static<typeof issueCategorySelectSchema>;
