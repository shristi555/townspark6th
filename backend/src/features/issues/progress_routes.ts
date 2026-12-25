import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { IssueProgressService } from "./progress_service";

const openApiDetails = getDetails("issueProgress");

export const issueProgressRoutes = new Elysia({
	name: "issue-progress-routes",
	prefix: "/progress",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.post(
		"/",
		async ({ body, user, status }) => {
			const data = await IssueProgressService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "IssueProgressInsertBody",
			response: {
				201: "IssueProgress",
			},
			parse: IssueProgressService.bodyParseMethod,
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await IssueProgressService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "IssueProgressDetails",
			},
		},
	)
	.patch(
		"/approve/:progressId",
		async ({ params, body, user, status }) => {
			const data = await IssueProgressService.approve(params.progressId, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forApplicationApprove,
			body: "AdminApproval",
			response: {
				200: "IssueProgressDetails",
			},
		},
	);
