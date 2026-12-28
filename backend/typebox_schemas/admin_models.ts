import Elysia, { t } from "elysia";

import { issueStatusSchema, reviewStatusSchema } from "./enums";
import { issueSchema } from "./issue_models";
import { issueProgressSchema } from "./issue_progress_models";
import {
	listOfObject,
	numericValue,
	optional,
	paginationRequestSchema,
	Ref,
	userProfileSchema,
	withPagination,
	type Infer,
} from "./utility_types";

export const adminStatsSchema = t.Object(
	{
		totalIssues: numericValue({
			description: "Total number of issues reported",
			default: 0,
		}),
		pendingIssues: numericValue({
			description: "Number of issues currently in pending status",
			default: 0,
		}),
		inProgressIssues: numericValue({
			description: "Number of issues currently in progress",
			default: 0,
		}),
		resolvedIssues: numericValue({
			description: "Number of issues that have been resolved",
			default: 0,
		}),
		deletedIssues: numericValue({
			description: "Number of issues that have been soft-deleted",
			default: 0,
		}),
		pendingUpdateApprovals: numericValue({
			description: "Number of issue progress update requests awaiting admin review",
			default: 0,
		}),
	},
	{
		$id: "AdminStats",
		description: "Overall issue and update approval statistics for the admin dashboard",
	},
);
export type AdminStats = Infer<typeof adminStatsSchema>;

export const adminUpdateApprovalSchema = t.Object(
	{
		...issueProgressSchema.properties,
		author: Ref(userProfileSchema),
		issue: Ref(issueSchema),
	},
	{
		$id: "AdminUpdateApproval",
		description: "An issue progress update request joined with its author and parent issue",
	},
);
export type AdminUpdateApproval = Infer<typeof adminUpdateApprovalSchema>;

export const adminUpdateApprovalListSchema = listOfObject(adminUpdateApprovalSchema);

export const adminUpdateApprovalSearchResultSchema = withPagination(adminUpdateApprovalSchema);
export type AdminUpdateApprovalSearchResult = Infer<typeof adminUpdateApprovalSearchResultSchema>;

export const adminUpdateApprovalQuerySchema = t.Object(
	{
		...paginationRequestSchema.properties,
		review: optional(Ref(reviewStatusSchema)),
	},
	{
		$id: "AdminUpdateApprovalQuery",
		title: "AdminUpdateApprovalQuery",
		description:
			"Query parameters for listing issue update approvals (defaults to pending review status)",
	},
);
export type AdminUpdateApprovalQuery = Infer<typeof adminUpdateApprovalQuerySchema>;

export const adminIssueStatusBodySchema = t.Object(
	{
		status: issueStatusSchema,
	},
	{
		$id: "AdminIssueStatusBody",
		description: "Payload for an admin to directly update an issue's status",
	},
);
export type AdminIssueStatusBody = Infer<typeof adminIssueStatusBodySchema>;

export const adminElysiaModels = new Elysia({
	name: "admin-models",
}).model({
	AdminStats: adminStatsSchema,
	AdminUpdateApproval: adminUpdateApprovalSchema,
	AdminUpdateApprovalList: adminUpdateApprovalListSchema,
	AdminUpdateApprovalSearchResult: adminUpdateApprovalSearchResultSchema,
	AdminUpdateApprovalQuery: adminUpdateApprovalQuerySchema,
	AdminIssueStatusBody: adminIssueStatusBodySchema,
});
