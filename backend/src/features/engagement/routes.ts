import { Elysia } from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { onlyLoggedProtection, optionalAuthPlugin } from "@/route-macros/auth-macro";

import { EngagementModels } from "./models";
import { EngagementService } from "./service";

const engagementPublicRoutes = new Elysia({ name: "engagement-public-routes" })
	.use(globalErrorHandler)
	.use(EngagementModels)
	.use(optionalAuthPlugin)
	.get(
		"/:id/comments",
		async ({ params, query, user, status }) => {
			const result = await EngagementService.listComments(params.id, query, user);
			return status(200, result);
		},
		{
			params: "EngagementIssueIdParams",
			query: "IssueCommentQuery",
			response: { 200: "IssueCommentListResponse" },
			detail: {
				summary: "List comments on a civic issue",
				description: "Returns paginated top-level comments with optional nested replies and viewer helpful vote state.",
			},
		},
	);

const engagementLoggedRoutes = new Elysia({ name: "engagement-logged-routes" })
	.use(globalErrorHandler)
	.use(EngagementModels)
	.use(onlyLoggedProtection)
	.post(
		"/:id/like",
		async ({ params, user, status }) => {
			const result = await EngagementService.toggleIssueLike(params.id, user);
			return status(200, result);
		},
		{
			params: "EngagementIssueIdParams",
			response: { 200: "ToggleIssueLikeResponse" },
			detail: {
				summary: "Toggle like on a civic issue",
				description: "Likes or unlikes a published civic issue and atomically updates likes_count.",
			},
		},
	)
	.post(
		"/:id/comments",
		async ({ params, body, user, status }) => {
			const result = await EngagementService.createComment(params.id, body, user);
			return status(201, result);
		},
		{
			params: "EngagementIssueIdParams",
			body: "CreateIssueCommentBody",
			response: { 201: "IssueCommentItem" },
			detail: {
				summary: "Post a comment or official notice on an issue",
				description:
					"Posts a neighborhood comment or reply. Setting isOfficialNotice=true requires Social Worker, Municipal Officer, or Admin role.",
			},
		},
	)
	.patch(
		"/:id/comments/:commentId",
		async ({ params, body, user, status }) => {
			const result = await EngagementService.updateComment(
				params.id,
				params.commentId,
				body,
				user,
			);
			return status(200, result);
		},
		{
			params: "IssueCommentParams",
			body: "UpdateIssueCommentBody",
			response: { 200: "IssueCommentItem" },
			detail: {
				summary: "Edit a comment",
				description: "Updates the body of an active comment authored by the authenticated user.",
			},
		},
	)
	.delete(
		"/:id/comments/:commentId",
		async ({ params, user, status }) => {
			const result = await EngagementService.deleteComment(params.id, params.commentId, user);
			return status(200, result);
		},
		{
			params: "IssueCommentParams",
			response: { 200: "EngagementDeleteResponse" },
			detail: {
				summary: "Soft-delete a comment",
				description: "Soft-deletes a comment (and active child replies) by the author or an admin, updating comments_count.",
			},
		},
	)
	.post(
		"/:id/comments/:commentId/helpful",
		async ({ params, user, status }) => {
			const result = await EngagementService.toggleCommentHelpful(
				params.id,
				params.commentId,
				user,
			);
			return status(200, result);
		},
		{
			params: "IssueCommentParams",
			response: { 200: "ToggleCommentHelpfulResponse" },
			detail: {
				summary: "Toggle helpful vote on a comment",
				description: "Marks or unmarks an issue comment as helpful and updates helpful_count.",
			},
		},
	);

export const EngagementRoutesController = new Elysia({
	name: "engagement-routes",
	prefix: "/issues",
	tags: ["Issue Engagement"],
})
	.use(engagementPublicRoutes)
	.use(engagementLoggedRoutes);
