import { Elysia } from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { adminOnlyProtection } from "@/route-macros/auth-macro";

import { CategoryModels } from "./models";
import { CategoriesService } from "./service";

const categoryPublicRoutes = new Elysia({ name: "categories-public-routes" })
	.use(globalErrorHandler)
	.use(CategoryModels)
	.get(
		"/",
		async ({ query, status }) => {
			const result = await CategoriesService.listCategories(query);
			return status(200, result);
		},
		{
			query: "IssueCategoryQuery",
			response: { 200: "IssueCategoryListResponse" },
			detail: {
				summary: "List issue categories",
				description: "Returns paginated civic issue categories ordered by displayOrder.",
			},
		},
	)
	.get(
		"/:idOrSlug",
		async ({ params, status }) => {
			const result = await CategoriesService.getCategoryByIdOrSlug(params.idOrSlug);
			return status(200, result);
		},
		{
			params: "CategoryIdOrSlugParams",
			response: { 200: "IssueCategory" },
			detail: {
				summary: "Get issue category by ID or slug",
				description: "Returns a single civic issue category.",
			},
		},
	);

const categoryAdminRoutes = new Elysia({ name: "categories-admin-routes" })
	.use(globalErrorHandler)
	.use(CategoryModels)
	.use(adminOnlyProtection)
	.post(
		"/",
		async ({ body, status }) => {
			const result = await CategoriesService.createCategory(body);
			return status(201, result);
		},
		{
			body: "CreateIssueCategoryBody",
			response: { 201: "IssueCategory" },
			detail: {
				summary: "Create issue category (Admin)",
				description: "Adds a new civic issue taxonomy category.",
			},
		},
	)
	.patch(
		"/:id",
		async ({ params, body, status }) => {
			const result = await CategoriesService.updateCategory(params.id, body);
			return status(200, result);
		},
		{
			params: "CategoryIdParams",
			body: "UpdateIssueCategoryBody",
			response: { 200: "IssueCategory" },
			detail: {
				summary: "Update issue category (Admin)",
				description: "Updates an existing civic issue category.",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, status }) => {
			const result = await CategoriesService.deleteCategory(params.id);
			return status(200, result);
		},
		{
			params: "CategoryIdParams",
			response: { 200: "CategoryDeleteResponse" },
			detail: {
				summary: "Delete issue category (Admin)",
				description: "Deletes a category if no civic issues reference it.",
			},
		},
	);

export const CategoriesRoutesController = new Elysia({
	name: "categories-routes",
	prefix: "/categories",
	tags: ["Issue Categories"],
})
	.use(categoryPublicRoutes)
	.use(categoryAdminRoutes);
