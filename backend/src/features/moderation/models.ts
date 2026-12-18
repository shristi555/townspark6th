import {
	commandTelemetryQuerySchema,
	commandTelemetryResponseSchema,
	issueUpdateTimelineItemSchema,
	moderationQueueListResponseSchema,
	moderationQueueQuerySchema,
	reviewIssueUpdateBodySchema,
} from "@database/typebox_types/issue_model";
import { uuid } from "@database/typebox_types/utility_types";
import { Elysia, t } from "elysia";

export const updateIdParamsSchema = t.Object({
	updateId: uuid("Unique identifier of the pending issue update request"),
});

export const ModerationModels = new Elysia({ name: "moderation-models" })
	.model("CommandTelemetryQuery", commandTelemetryQuerySchema)
	.model("CommandTelemetryResponse", commandTelemetryResponseSchema)
	.model("ModerationQueueQuery", moderationQueueQuerySchema)
	.model("ModerationQueueListResponse", moderationQueueListResponseSchema)
	.model("ReviewIssueUpdateBody", reviewIssueUpdateBodySchema)
	.model("ModerationReviewedUpdate", issueUpdateTimelineItemSchema)
	.model("UpdateIdParams", updateIdParamsSchema);
