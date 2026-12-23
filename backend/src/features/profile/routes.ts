import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { optionalAuthPlugin } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { ProfileService } from "./service";

const openApiDetails = getDetails("profile");

export const profileRoutes = new Elysia({
	name: "profile-routes",
	prefix: "/profile",
})
	.use(optionalAuthPlugin)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/mine",
		async ({ query, user, status }) => {
			const data = await ProfileService.getMineDetails(user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSearch,
			response: {
				200: "UserProfileDetails",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const data = await ProfileService.getUserDetails(params.id, user);
			return status(200, data);
		},
		{
			detail: openApiDetails.forSelectById,
			response: {
				200: "UserProfileDetails",
			},
		},
	);
