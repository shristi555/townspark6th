import { Elysia } from "elysia";

import { globalErrorHandler } from "@/error_handler";
import {
	officerOrAdminProtection,
	onlyLoggedProtection,
	optionalAuthPlugin,
} from "@/route-macros/auth-macro";

import { IssueModels } from "./models";
import { IssuesService } from "./service";

const issuePublicRoutes = new Elysia({ name: "issues-public-routes" })
	.use(globalErrorHandler)
	.use(IssueModels)
	.use(optionalAuthPlugin)
	.get(
		"/",
		async ({ query, user, status }) => {
			const result = await IssuesService.listIssues(query, user);
			return status(200, result);
		},
		{
			query: "IssueQuery",
			response: { 200: "IssueListResponse" },
			detail: {
				summary: "List civic issues",
				description:
					"Powers the Public Locality Feed, Interactive Map Explorer, and Admin Command Dashboard with spatial, status, category, and search filters.",
			},
		},
	)
	.get(
		"/nearby-duplicates",
		async ({ query, user, status }) => {
			const result = await IssuesService.findNearbyDuplicates(query, user);
			return status(200, result);
		},
		{
			query: "NearbyDuplicateQuery",
			response: { 200: "NearbyDuplicateListResponse" },
			detail: {
				summary: "Find active issues within 500m",
				description:
					"Step 2 duplicate verification lookup returning nearby active same-category issues ordered by nearest distance.",
			},
		},
	)
	.get(
		"/ticket/:ticketCode",
		async ({ params, user, status }) => {
			const result = await IssuesService.getIssueDetail(params.ticketCode, user, true);
			return status(200, result);
		},
		{
			params: "IssueTicketParams",
			response: { 200: "IssueDetail" },
			detail: {
				summary: "Get civic issue by ticket code",
				description: "Returns full issue detail, gallery, timeline, and co-reporters by ticket code (e.g. TS-1001).",
			},
		},
	)
	.get(
		"/:id",
		async ({ params, user, status }) => {
			const result = await IssuesService.getIssueDetail(params.id, user, false);
			return status(200, result);
		},
		{
			params: "IssueIdParams",
			response: { 200: "IssueDetail" },
			detail: {
				summary: "Get civic issue by ID",
				description: "Returns full issue detail, ordered attachments, timeline, and recent co-reporters.",
			},
		},
	)
	.get(
		"/:id/co-reporters",
		async ({ params, query, status }) => {
			const result = await IssuesService.listCoReporters(params.id, query.page, query.limit);
			return status(200, result);
		},
		{
			params: "IssueIdParams",
			query: "IssuePaginationQuery",
			response: { 200: "IssueCoReporterListResponse" },
			detail: {
				summary: "List 500m co-reporters for an issue",
				description: "Returns citizens who confirmed this issue within 500m along with proof photos.",
			},
		},
	)
	.get(
		"/:id/updates",
		async ({ params, query, status }) => {
			const result = await IssuesService.listIssueUpdates(params.id, query.page, query.limit);
			return status(200, result);
		},
		{
			params: "IssueIdParams",
			query: "IssuePaginationQuery",
			response: { 200: "IssueUpdateListResponse" },
			detail: {
				summary: "List chronological timeline updates for an issue",
				description: "Returns approved, auto-approved, and pending progress updates for the issue timeline.",
			},
		},
	);

const issueLoggedRoutes = new Elysia({ name: "issues-logged-routes" })
	.use(globalErrorHandler)
	.use(IssueModels)
	.use(onlyLoggedProtection)
	.post(
		"/",
		async ({ body, user, status }) => {
			const result = await IssuesService.createIssue(body, user);
			return status(201, result);
		},
		{
			body: "CreateIssueBody",
			parse: "multipart/form-data",
			response: { 201: "IssueDetail" },
			detail: {
				summary: "Publish a new civic issue",
				description: "Publishes a new civic issue with optional photo attachments and initializes the progress timeline.",
			},
		},
	)
	.post(
		"/drafts",
		async ({ body, user, status }) => {
			const result = await IssuesService.saveDraft(body, user);
			return status(201, result);
		},
		{
			body: "SaveIssueDraftBody",
			parse: "multipart/form-data",
			response: { 201: "IssueDetail" },
			detail: {
				summary: "Save a civic issue draft",
				description: "Saves an incomplete civic issue privately as a draft for later completion and publication.",
			},
		},
	)
	.patch(
		"/:id",
		async ({ params, body, user, status }) => {
			const result = await IssuesService.updateIssue(params.id, body, user);
			return status(200, result);
		},
		{
			params: "IssueIdParams",
			body: "UpdateIssueBody",
			parse: "multipart/form-data",
			response: { 200: "IssueDetail" },
			detail: {
				summary: "Edit an issue or publish a draft",
				description: "Allows the original reporter (in draft/pending) or an admin to edit fields, manage photos, or publish a draft.",
			},
		},
	)
	.delete(
		"/:id",
		async ({ params, user, status }) => {
			const result = await IssuesService.deleteIssue(params.id, user);
			return status(200, result);
		},
		{
			params: "IssueIdParams",
			response: { 200: "IssueDeleteResponse" },
			detail: {
				summary: "Delete a draft issue (or any issue as Admin)",
				description: "Reporters may delete only their own draft issues; admins may delete any issue along with stored photos.",
			},
		},
	)
	.post(
		"/:id/co-reports",
		async ({ params, body, user, status }) => {
			const result = await IssuesService.confirmCoReport(params.id, body, user);
			return status(201, result);
		},
		{
			params: "IssueIdParams",
			body: "ConfirmCoReportBody",
			parse: "multipart/form-data",
			response: { 201: "IssueCoReporterItem" },
			detail: {
				summary: "Confirm 500m duplicate or follow an issue",
				description: "Confirms an active nearby issue within 500m (incrementing co_reporters_count) or follows it passively.",
			},
		},
	)
	.patch(
		"/:id/co-reports/subscription",
		async ({ params, body, user, status }) => {
			const result = await IssuesService.updateCoReportSubscription(params.id, body, user);
			return status(200, result);
		},
		{
			params: "IssueIdParams",
			body: "UpdateCoReportSubscriptionBody",
			response: { 200: "IssueCoReporter" },
			detail: {
				summary: "Toggle notifications for a co-reported or followed issue",
				description: "Updates whether the authenticated citizen receives status change notifications for this issue.",
			},
		},
	)
	.delete(
		"/:id/co-reports",
		async ({ params, user, status }) => {
			const result = await IssuesService.removeCoReport(params.id, user);
			return status(200, result);
		},
		{
			params: "IssueIdParams",
			response: { 200: "IssueDeleteResponse" },
			detail: {
				summary: "Remove co-report or unfollow an issue",
				description: "Removes the authenticated user's co-report/follow record and cleans up any co-report proof attachments.",
			},
		},
	)
	.post(
		"/:id/updates",
		async ({ params, body, user, status }) => {
			const result = await IssuesService.createIssueUpdate(params.id, body, user);
			return status(201, result);
		},
		{
			params: "IssueIdParams",
			body: "CreateIssueUpdateBody",
			parse: "multipart/form-data",
			response: { 201: "IssueUpdateTimelineItem" },
			detail: {
				summary: "Submit a progress update or community verification request",
				description:
					"Original reporter updates are auto-approved and apply allowed transitions immediately; community updates enter the moderation queue.",
			},
		},
	);

const issueOfficerRoutes = new Elysia({ name: "issues-officer-routes" })
	.use(globalErrorHandler)
	.use(IssueModels)
	.use(officerOrAdminProtection)
	.post(
		"/:id/status-override",
		async ({ params, body, user, status }) => {
			const result = await IssuesService.officerStatusOverride(params.id, body, user);
			return status(200, result);
		},
		{
			params: "IssueIdParams",
			body: "OfficerStatusOverrideBody",
			parse: "multipart/form-data",
			response: { 200: "IssueDetail" },
			detail: {
				summary: "Direct officer status override",
				description:
					"Allows a scoped Municipal Officer (with canDirectOverride) or Admin to directly change an issue's official status.",
			},
		},
	);

export const IssuesRoutesController = new Elysia({
	name: "issues-routes",
	prefix: "/issues",
	tags: ["Civic Issues"],
})
	.use(issuePublicRoutes)
	.use(issueLoggedRoutes)
	.use(issueOfficerRoutes);
