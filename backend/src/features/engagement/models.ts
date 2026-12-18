import {
	createIssueCommentBodySchema,
	issueCommentItemSchema,
	issueCommentListResponseSchema,
	issueCommentQuerySchema,
	toggleCommentHelpfulResponseSchema,
	toggleIssueLikeResponseSchema,
	updateIssueCommentBodySchema,
} from "@database/typebox_types/engagement_model";
import { deleteResponseSchema, idParamsSchema, uuid } from "@database/typebox_types/utility_types";
import { Elysia, t } from "elysia";

export const issueCommentParamsSchema = t.Object({
	id: uuid("Parent civic issue identifier"),
	commentId: uuid("Comment identifier"),
});

export const EngagementModels = new Elysia({ name: "engagement-models" })
	.model("ToggleIssueLikeResponse", toggleIssueLikeResponseSchema)
	.model("IssueCommentItem", issueCommentItemSchema)
	.model("IssueCommentListResponse", issueCommentListResponseSchema)
	.model("IssueCommentQuery", issueCommentQuerySchema)
	.model("CreateIssueCommentBody", createIssueCommentBodySchema)
	.model("UpdateIssueCommentBody", updateIssueCommentBodySchema)
	.model("ToggleCommentHelpfulResponse", toggleCommentHelpfulResponseSchema)
	.model("EngagementIssueIdParams", idParamsSchema)
	.model("IssueCommentParams", issueCommentParamsSchema)
	.model("EngagementDeleteResponse", deleteResponseSchema);
