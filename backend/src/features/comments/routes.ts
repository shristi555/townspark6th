import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { IssueCommentService } from "./service";

const openApiDetails = getDetails("comments");

export const issueCommentsRoutes = new Elysia({
	name: "issue-comments-routes",
	prefix: "/comments",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await IssueCommentService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "IssueCommentSearchFilter",
			response: {
				200: "IssueCommentDetailsSearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await IssueCommentService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "IssueCommentDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await IssueCommentService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "IssueCommentInsertBody",
			response: {
				201: "IssueComment",
			},
			parse: IssueCommentService.bodyParseMethod,
		},
	)
	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await IssueCommentService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "IssueCommentUpdateBody",
			response: {
				200: "IssueComment",
			},
			parse: IssueCommentService.bodyParseMethod,
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const res = await IssueCommentService.delete(params.id, user);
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
			const data = await IssueCommentService.toggleLike(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forToggleLike,
			response: {
				200: "IssueCommentLikeResponse",
			},
		},
	);
