import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import {
	adminOnlyProtection,
	onlyLoggedProtection,
	optionalAuthPlugin,
} from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helpers";
import { StoryServiceModels } from "./models";
import { StoryService } from "./service";

const openApiDetails = getDetails("story");

const nonLoggedRoutes = new Elysia()
	.use(globalErrorHandler)
	.use(StoryServiceModels)
	.use(optionalAuthPlugin)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await StoryService.selectAll(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectAll,
			query: "StorySearchFilter",
			response: {
				200: "StoryArray",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await StoryService.selectById(params.id, user);

			return status(200, data);
		},
		{
			detail: openApiDetails.forSingleSelect,
			response: {
				200: "StorySelect",
			},
		},
	);

const loggedRoutes = new Elysia()
	.use(globalErrorHandler)
	.use(StoryServiceModels)
	.use(onlyLoggedProtection)

	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await StoryService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "StoryInsert",
			response: {
				201: "StorySelect",
			},
			parse: "multipart/form-data",
		},
	)

	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await StoryService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "StoryUpdate",
			response: {
				200: "StorySelect",
			},
			parse: "multipart/form-data",
		},
	)

	.get(
		"/self",
		async ({ user, status }) => {
			const data = await StoryService.selfSelect(user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelfSelect,
			response: {
				200: "StorySelfSelect",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const data = await StoryService.delete(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forDelete,
			response: {
				200: "deleteResponse",
			},
		},
	)

	.patch(
		"/like/:id",
		async ({ params, user, status }) => {
			const data = await StoryService.toggleLike(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forToggleLike,
			response: {
				200: "toggleLikeResponse",
			},
		},
	);

const adminOnlyRoutes = new Elysia()
	.use(globalErrorHandler)
	.use(StoryServiceModels)
	.use(adminOnlyProtection)
	.delete(
		"/admin-delete/:id",
		async ({ user, params, status, body }) => {
			const data = await StoryService.adminDelete(params.id, user, body.reason);
			return status(200, data);
		},
		{
			detail: openApiDetails.forAdminDelete,
			body: "adminDeleteRequest",
			params: "adminDeleteParams",
			response: {
				200: "deleteResponse",
			},
		},
	);

export const StoryRoutesController = new Elysia({
	name: "story-routes",
	prefix: "/story",
})
	.use(nonLoggedRoutes)
	.use(loggedRoutes)
	.use(adminOnlyRoutes);
