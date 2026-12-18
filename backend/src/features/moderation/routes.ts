import { Elysia } from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { officerOrAdminProtection, officialStaffProtection } from "@/route-macros/auth-macro";

import { ModerationModels } from "./models";
import { ModerationService } from "./service";

const moderationStaffRoutes = new Elysia({ name: "moderation-staff-routes" })
	.use(globalErrorHandler)
	.use(ModerationModels)
	.use(officialStaffProtection)
	.get(
		"/telemetry",
		async ({ query, user, status }) => {
			const result = await ModerationService.getTelemetry(query, user);
			return status(200, result);
		},
		{
			query: "CommandTelemetryQuery",
			response: { 200: "CommandTelemetryResponse" },
			detail: {
				summary: "Get officer command dashboard telemetry",
				description:
					"Returns scoped KPI counters (active issues, status breakdown, awaiting verification, resolved this month, and total citizens involved).",
			},
		},
	)
	.get(
		"/updates",
		async ({ query, user, status }) => {
			const result = await ModerationService.listQueue(query, user);
			return status(200, result);
		},
		{
			query: "ModerationQueueQuery",
			response: { 200: "ModerationQueueListResponse" },
			detail: {
				summary: "List update verification & moderation queue",
				description:
					"Returns community update requests scoped to the official's assigned jurisdictions, sorted by community impact or submission time.",
			},
		},
	);

const moderationOfficerRoutes = new Elysia({ name: "moderation-officer-routes" })
	.use(globalErrorHandler)
	.use(ModerationModels)
	.use(officerOrAdminProtection)
	.post(
		"/updates/:updateId/review",
		async ({ params, body, user, status }) => {
			const result = await ModerationService.reviewUpdate(params.updateId, body, user);
			return status(200, result);
		},
		{
			params: "UpdateIdParams",
			body: "ReviewIssueUpdateBody",
			response: { 200: "ModerationReviewedUpdate" },
			detail: {
				summary: "Approve or reject a community update request",
				description:
					"Approves (applying optional status transition) or rejects (requiring structured rejectionReason) a pending update request within officer jurisdiction.",
			},
		},
	);

export const ModerationRoutesController = new Elysia({
	name: "moderation-routes",
	prefix: "/moderation",
	tags: ["Moderation & Command"],
})
	.use(moderationStaffRoutes)
	.use(moderationOfficerRoutes);
