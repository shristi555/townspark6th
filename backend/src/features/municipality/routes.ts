import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { MunicipalityService } from "./service";

const openApiDetails = getDetails("issues");

export const municipalityRoutes = new Elysia({
	name: "issue-comments-routes",
	prefix: "/municipality",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.get(
		"/",
		async ({ query, user, status }) => {
			const data = await MunicipalityService.search(query, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			query: "MunicipalitySearchFilter",
			response: {
				200: "MunicipalitySearchResult",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await MunicipalityService.selectById(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "MunicipalityDetails",
			},
		},
	)
	.post(
		"/",
		async ({ user, body, status }) => {
			const data = await MunicipalityService.insert(body, user);
			return status(201, data);
		},
		{
			detail: openApiDetails.forInsert,
			body: "MunicipalityInsertBody",
			response: {
				201: "Municipality",
			},
			parse: MunicipalityService.bodyParseMethod,
		},
	)
	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const data = await MunicipalityService.update(params.id, body, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forUpdate,
			body: "MunicipalityUpdateBody",
			response: {
				200: "Municipality",
			},
			parse: MunicipalityService.bodyParseMethod,
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			await MunicipalityService.delete(params.id, user);
			return status("No Content");
		},
		{
			detail: openApiDetails.forDelete,
		},
	);
