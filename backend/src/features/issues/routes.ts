import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { issueProgressRoutes } from "./progress_routes";
import { IssueService } from "./service";

const openApiDetails = getDetails("issues");

export const issueRoutes = new Elysia({
	name: "issue-routes",
	prefix: "/issues",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await IssueService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "IssueSearchFilter",
			response: {
				200: "IssueSearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await IssueService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "IssueDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await IssueService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "IssueInsertBody",
			response: {
				201: "Issue",
			},
			parse: IssueService.bodyParseMethod,
		},
	)
	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await IssueService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "IssueUpdateBody",
			response: {
				200: "Issue",
			},
			parse: IssueService.bodyParseMethod,
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await IssueService.delete(params.id, user);
			return status(200, res);
		},
		{
			detail: openApiDetails.forDelete,
			response: {
				200: "DeleteResponse",
			},
		},
	)
	.patch(
		"/:id/like",
		async ({ params, user, status }) => {
			const data = await IssueService.toggleLike(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forToggleLike,
			response: {
				200: "IssueLikeResponse",
			},
		},
	)
	.use(issueProgressRoutes);
