import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import {
	adminOnlyProtection,
	onlyLoggedProtection,
	optionalAuthPlugin,
} from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helpers";
import { PostsServiceModels } from "./models";
import { PostsService } from "./service";

const openApiDetails = getDetails("posts");

const nonLoggedRoutes = new Elysia()
	.use(globalErrorHandler)
	.use(PostsServiceModels)
	.use(optionalAuthPlugin)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await PostsService.selectAll(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectAll,
			query: "PostsSearchFilter",
			response: {
				200: "PostsArray",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await PostsService.selectById(params.id, user);

			return status(200, data);
		},
		{
			detail: openApiDetails.forSingleSelect,
			response: {
				200: "PostsSelect",
			},
		},
	);

const loggedRoutes = new Elysia()
	.use(globalErrorHandler)
	.use(PostsServiceModels)
	.use(onlyLoggedProtection)

	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await PostsService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "PostsInsert",
			response: {
				201: "PostsSelect",
			},
			parse: "multipart/form-data",
		},
	)

	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await PostsService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "PostsUpdate",
			response: {
				200: "PostsSelect",
			},
			parse: "multipart/form-data",
		},
	)

	.get(
		"/self",
		async ({ user, status }) => {
			const data = await PostsService.selfSelect(user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelfSelect,
			response: {
				200: "PostsSelfSelect",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const data = await PostsService.delete(params.id, user);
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
			const data = await PostsService.toggleLike(params.id, user);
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
	.use(PostsServiceModels)
	.use(adminOnlyProtection)
	.delete(
		"/admin-delete/:id",
		async ({ user, params, status, body }) => {
			const data = await PostsService.adminDelete(params.id, user, body.reason);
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

export const PostsRoutesController = new Elysia({
	name: "posts-routes",
	prefix: "/posts",
})
	.use(nonLoggedRoutes)
	.use(loggedRoutes)
	.use(adminOnlyRoutes);
