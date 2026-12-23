import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { CategoryService } from "./service";

const openApiDetails = getDetails("categories");

export const IssueCategorysRoutes = new Elysia({
	name: "issue-categories-routes",
	prefix: "/categories",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await CategoryService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "IssueCategorySearchFilter",
			response: {
				200: "IssueCategorySearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await CategoryService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "IssueCategoryDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await CategoryService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "IssueCategoryInsertBody",
			response: {
				201: "IssueCategory",
			},
			parse: CategoryService.bodyParseMethod,
		},
	)
	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await CategoryService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "IssueCategoryUpdateBody",
			response: {
				200: "IssueCategory",
			},
			parse: CategoryService.bodyParseMethod,
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await CategoryService.delete(params.id, user);
			return status(200, res);
		},
		{
			detail: openApiDetails.forDelete,
			response: {
				200: "DeleteResponse",
			},
		},
	);
