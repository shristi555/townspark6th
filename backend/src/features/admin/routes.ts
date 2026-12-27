import { elysiaModels } from "@schemas/elysia_models";
import Elysia from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { adminOnlyProtection } from "@/route-macros/auth-macro";

import { getDetails } from "../open_api_helper";
import { AdminService } from "./service";

const openApiDetails = getDetails("admin");

export const adminRoutes = new Elysia({
	name: "admin-routes",
	prefix: "/admin",
})
	.use(adminOnlyProtection)
	.use(elysiaModels)
	.use(globalErrorHandler)
	.get(
		"/stats",
		async ({ user, status }) => {
			const data = await AdminService.getStats(user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forAdminSelect,
				summary: "Get admin dashboard statistics",
				description:
					"Returns overall issue counts (total, pending, in progress, resolved) and pending update approval count (Needs admin privileges)",
				operationId: "getAdminStats",
			},
			response: {
				200: "AdminStats",
			},
		},
	)
	.get(
		"/update-approvals",
		async ({ query, user, status }) => {
			const data = await AdminService.getUpdateApprovals(query, user);
			return status(200, data);
		},
		{
			detail: {
				...openApiDetails.forSelectPendingApplication,
				summary: "List issue update approvals for admin review",
				description:
					"Returns paginated issue progress update requests joined with their parent issue and author (defaults to pending review status; needs admin privileges)",
				operationId: "getAdminUpdateApprovals",
			},
			query: "AdminUpdateApprovalQuery",
			response: {
				200: "AdminUpdateApprovalSearchResult",
			},
		},
	);
