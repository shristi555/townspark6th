import type { Static } from "elysia";
import { t } from "elysia";

import { paginationProperties, paginationRequestProperties, uuid } from "./utility_types";

const categorySlugField = t.String({
	minLength: 1,
	maxLength: 64,
	pattern: "^[a-z0-9]+(?:[-_][a-z0-9]+)*$",
	description: "Unique machine-readable category key",
	examples: ["water_supply", "roads_potholes"],
});

const categoryNameField = t.String({
	minLength: 2,
	maxLength: 100,
	description: "Full display name of the civic issue category",
	examples: ["Water Supply & Leakage", "Roads & Potholes"],
});

const categoryShortNameField = t.String({
	minLength: 1,
	maxLength: 50,
	description: "Compact chip label for mobile and map filter pills",
	examples: ["Water", "Roads"],
});

const categoryIconNameField = t.String({
	minLength: 1,
	maxLength: 64,
	description: "Material or UI icon identifier for category badges and map pins",
	examples: ["water_drop", "traffic", "lightbulb"],
});

export const issueCategorySummarySchema = t.Object(
	{
		id: uuid("Unique identifier of the issue category"),
		slug: categorySlugField,
		name: categoryNameField,
		shortName: categoryShortNameField,
		iconName: categoryIconNameField,
		displayOrder: t.Integer({
			default: 0,
			description: "Deterministic sort order for category pills",
			examples: [1, 2, 3],
		}),
	},
	{ description: "Compact issue category summary for filter pills, map pins, and issue cards" },
);

export const issueCategorySchema = t.Object(
	{
		id: uuid("Unique identifier of the issue category"),
		slug: categorySlugField,
		name: categoryNameField,
		shortName: categoryShortNameField,
		iconName: categoryIconNameField,
		displayOrder: t.Integer({
			default: 0,
			description: "Deterministic pill ordering",
			examples: [0, 1, 2],
		}),
		isActive: t.Boolean({
			default: true,
			description: "Whether the category is active for new issue submissions",
		}),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Standardized civic issue taxonomy record" },
);

export const createIssueCategoryBodySchema = t.Object(
	{
		slug: categorySlugField,
		name: categoryNameField,
		shortName: categoryShortNameField,
		iconName: categoryIconNameField,
		displayOrder: t.Optional(
			t.Integer({
				default: 0,
				description: "Display ordering priority",
				examples: [0, 1],
			}),
		),
		isActive: t.Optional(t.Boolean({ default: true })),
	},
	{ description: "Request body for creating a new civic issue category" },
);

export const updateIssueCategoryBodySchema = t.Object(
	{
		slug: t.Optional(categorySlugField),
		name: t.Optional(categoryNameField),
		shortName: t.Optional(categoryShortNameField),
		iconName: t.Optional(categoryIconNameField),
		displayOrder: t.Optional(t.Integer()),
		isActive: t.Optional(t.Boolean()),
	},
	{ description: "Request body for updating an existing civic issue category" },
);

export const issueCategoryQuerySchema = t.Object(
	{
		isActive: t.Optional(
			t.Boolean({
				description: "Filter categories by active status",
				examples: [true],
			}),
		),
		searchQuery: t.Optional(
			t.String({
				maxLength: 100,
				description: "Search categories by name, short name, or slug",
				examples: ["Water"],
			}),
		),
		...paginationRequestProperties,
	},
	{ description: "Query parameters for listing issue categories" },
);

export const issueCategoryListResponseSchema = t.Object(
	{
		data: t.Array(issueCategorySchema),
		...paginationProperties,
	},
	{ description: "Paginated list of civic issue categories" },
);

export type IssueCategorySummary = Static<typeof issueCategorySummarySchema>;
export type IssueCategory = Static<typeof issueCategorySchema>;
export type CreateIssueCategoryBody = Static<typeof createIssueCategoryBodySchema>;
export type UpdateIssueCategoryBody = Static<typeof updateIssueCategoryBodySchema>;
export type IssueCategoryQuery = Static<typeof issueCategoryQuerySchema>;
export type IssueCategoryListResponse = Static<typeof issueCategoryListResponseSchema>;
