import {
	createIssueCategoryBodySchema,
	issueCategoryListResponseSchema,
	issueCategoryQuerySchema,
	issueCategorySchema,
	updateIssueCategoryBodySchema,
} from "@database/typebox_types/category_model";
import { deleteResponseSchema, idParamsSchema } from "@database/typebox_types/utility_types";
import { Elysia, t } from "elysia";

export const categoryIdOrSlugParamsSchema = t.Object({
	idOrSlug: t.String({
		minLength: 1,
		maxLength: 64,
		description: "UUID or slug identifier of the issue category",
		examples: ["water_supply", "550e8400-e29b-41d4-a716-446655440000"],
	}),
});

export const CategoryModels = new Elysia({ name: "category-models" })
	.model("IssueCategory", issueCategorySchema)
	.model("IssueCategoryListResponse", issueCategoryListResponseSchema)
	.model("IssueCategoryQuery", issueCategoryQuerySchema)
	.model("CreateIssueCategoryBody", createIssueCategoryBodySchema)
	.model("UpdateIssueCategoryBody", updateIssueCategoryBodySchema)
	.model("CategoryIdParams", idParamsSchema)
	.model("CategoryIdOrSlugParams", categoryIdOrSlugParamsSchema)
	.model("CategoryDeleteResponse", deleteResponseSchema);
