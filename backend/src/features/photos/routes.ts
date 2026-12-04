import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import {
	adminOnlyProtection,
	onlyLoggedProtection,
	optionalAuthPlugin,
} from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helpers";
import { PhotosServiceModels } from "./models";
import { PhotosService } from "./service";

const openApiDetails = getDetails("photos");

const nonLoggedRoutes = new Elysia()
	.use(globalErrorHandler)
	.use(PhotosServiceModels)
	.use(optionalAuthPlugin)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await PhotosService.selectAll(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectAll,
			query: "PhotosSearchFilter",
			response: {
				200: "PhotosArray",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await PhotosService.selectById(params.id, user);

			return status(200, data);
		},
		{
			detail: openApiDetails.forSingleSelect,
			response: {
				200: "PhotosSelect",
			},
		},
	);

const loggedRoutes = new Elysia()
	.use(globalErrorHandler)
	.use(PhotosServiceModels)
	.use(onlyLoggedProtection)

	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await PhotosService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "PhotosInsert",
			response: {
				201: "PhotosSelect",
			},
			parse: "multipart/form-data",
		},
	)

	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await PhotosService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "PhotosUpdate",
			response: {
				200: "PhotosSelect",
			},
			parse: "multipart/form-data",
		},
	)

	.get(
		"/self",
		async ({ user, status }) => {
			const data = await PhotosService.selfSelect(user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelfSelect,
			response: {
				200: "PhotosSelfSelect",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const data = await PhotosService.delete(params.id, user);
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
			const data = await PhotosService.toggleLike(params.id, user);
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
	.use(PhotosServiceModels)
	.use(adminOnlyProtection)
	.delete(
		"/admin-delete/:id",
		async ({ user, params, status, body }) => {
			const data = await PhotosService.adminDelete(params.id, user, body.reason);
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

export const PhotosRoutesController = new Elysia({
	name: "photos-routes",
	prefix: "/photos",
})
	.use(nonLoggedRoutes)
	.use(loggedRoutes)
	.use(adminOnlyRoutes);
