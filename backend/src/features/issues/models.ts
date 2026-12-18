import {
	confirmCoReportBodySchema,
	createIssueBodySchema,
	createIssueUpdateBodySchema,
	issueCoReporterItemSchema,
	issueCoReporterListResponseSchema,
	issueCoReporterSchema,
	issueDetailSchema,
	issueListResponseSchema,
	issueQuerySchema,
	issueUpdateListResponseSchema,
	issueUpdateTimelineItemSchema,
	nearbyDuplicateListResponseSchema,
	nearbyDuplicateQuerySchema,
	officerStatusOverrideBodySchema,
	saveIssueDraftBodySchema,
	updateCoReportSubscriptionBodySchema,
	updateIssueBodySchema,
} from "@database/typebox_types/issue_model";
import {
	deleteResponseSchema,
	idParamsSchema,
	paginationRequestProperties,
} from "@database/typebox_types/utility_types";
import { Elysia, t } from "elysia";

export const ticketCodeParamsSchema = t.Object({
	ticketCode: t.String({
		minLength: 3,
		maxLength: 20,
		description: "Human-readable sequential ticket code (e.g. TS-1001)",
		examples: ["TS-1001"],
	}),
});

export const paginationQuerySchema = t.Object({
	...paginationRequestProperties,
});

export const IssueModels = new Elysia({ name: "issue-models" })
	.model("IssueQuery", issueQuerySchema)
	.model("IssueListResponse", issueListResponseSchema)
	.model("IssueDetail", issueDetailSchema)
	.model("CreateIssueBody", createIssueBodySchema)
	.model("SaveIssueDraftBody", saveIssueDraftBodySchema)
	.model("UpdateIssueBody", updateIssueBodySchema)
	.model("NearbyDuplicateQuery", nearbyDuplicateQuerySchema)
	.model("NearbyDuplicateListResponse", nearbyDuplicateListResponseSchema)
	.model("IssueCoReporter", issueCoReporterSchema)
	.model("IssueCoReporterItem", issueCoReporterItemSchema)
	.model("IssueCoReporterListResponse", issueCoReporterListResponseSchema)
	.model("ConfirmCoReportBody", confirmCoReportBodySchema)
	.model("UpdateCoReportSubscriptionBody", updateCoReportSubscriptionBodySchema)
	.model("IssueUpdateTimelineItem", issueUpdateTimelineItemSchema)
	.model("IssueUpdateListResponse", issueUpdateListResponseSchema)
	.model("CreateIssueUpdateBody", createIssueUpdateBodySchema)
	.model("OfficerStatusOverrideBody", officerStatusOverrideBodySchema)
	.model("IssueIdParams", idParamsSchema)
	.model("IssueTicketParams", ticketCodeParamsSchema)
	.model("IssuePaginationQuery", paginationQuerySchema)
	.model("IssueDeleteResponse", deleteResponseSchema);
