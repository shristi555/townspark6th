import Elysia, { t } from "elysia";

import { issueStatusSchema, reviewStatusSchema } from "./enums";
import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	buildUpdateSchema,
	listOfObject,
	multipleImageInsert,
	multipleImageSelect,
	optional,
	Ref,
	userProfileSchema,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

const baseIssueProgressSchema = t.Object({
	issueId: uuid("issue being updated"),
	title: t.String({
		maxLength: 200,
		description: "The title of the progress update",
		examples: ["Repair work started"],
	}),
	description: t.String({
		description: "The details of the progress update",
		examples: ["The municipality has started filling the hole"],
	}),
	newStatus: issueStatusSchema,
});

/// `authorId` comes from the session and `review` is decided by the server
export const issueProgressInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		...baseIssueProgressSchema.properties,
		proofImages: optional(multipleImageInsert("proof of progress")),
	},
	{
		$id: "IssueProgressInsertBody",
		description: "The payload to give when submitting a progress update on an issue",
	},
);
export type IssueProgressInsertBody = Infer<typeof issueProgressInsertSchema>;

export const issueProgressUpdateSchema = buildUpdateSchema(issueProgressInsertSchema);
export type IssueProgressUpdateBody = Infer<typeof issueProgressUpdateSchema>;

export const issueProgressSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		...baseIssueProgressSchema.properties,
		authorId: t.String({ description: "The id of the user who submitted this update" }),
		review: reviewStatusSchema,
		reviewReason: optional(
			t.String({
				description:
					"The reason provided by the admin when approving or rejecting this progress update",
			}),
		),
		proofImages: optional(multipleImageSelect("proof of progress")),
	},
	{ $id: "IssueProgress", description: "A progress update of an issue" },
);
export type IssueProgress = Infer<typeof issueProgressSchema>;

export const issueProgressListSchema = listOfObject(issueProgressSchema);

export const issueProgressSearchResultSchema = withPagination(issueProgressSchema);
export type IssueProgressSearchResult = Infer<typeof issueProgressSearchResultSchema>;

export const issueProgressDetailsSchema = t.Object(
	{
		...issueProgressSchema.properties,
		author: Ref(userProfileSchema),
	},
	{
		$id: "IssueProgressDetails",
		description: "A progress update of an issue with its author details",
	},
);
export type IssueProgressDetails = Infer<typeof issueProgressDetailsSchema>;

export const issueProgressSearchFields = ["title", "description"] as const;
export type IssueProgressSearchFields = (typeof issueProgressSearchFields)[number];

export const issueProgressOrderByFields = ["title", "created_at"] as const;
export type IssueProgressOrderByFields = (typeof issueProgressOrderByFields)[number];

export const issueProgressSearchFieldSchema = buildSearchFieldEnum(issueProgressSearchFields, {
	itemName: "issueProgress",
});

export const issueProgressOrderByFieldSchema = buildOrderByFieldEnum(issueProgressOrderByFields, {
	itemName: "issueProgress",
});

const _issueProgressSearchFilterSchema = buildSearchFilterSchema({
	itemName: "issueProgress",
	searchFields: issueProgressSearchFieldSchema,
	orderByFields: issueProgressOrderByFieldSchema,
	queryExamples: ["repair started"],
});

export const issueProgressSearchFilterSchema = t.Object(
	{
		..._issueProgressSearchFilterSchema.properties,
		issueId: optional(uuid("issue to filter progress updates by")),
		review: optional(Ref(reviewStatusSchema)),
		newStatus: optional(Ref(issueStatusSchema)),
	},
	{
		$id: "IssueProgressSearchFilter",
		title: "IssueProgressSearchFilter",
		description: "The search filter for IssueProgress",
	},
);
export type IssueProgressSearchFilter = Infer<typeof issueProgressSearchFilterSchema>;
export type IssueProgressSearchFilterTSchema = typeof issueProgressSearchFilterSchema;

export const issueProgressElysiaModels = new Elysia({
	name: "issue-progress-models",
}).model({
	IssueProgressInsertBody: issueProgressInsertSchema,
	IssueProgressUpdateBody: issueProgressUpdateSchema,
	IssueProgress: issueProgressSchema,
	IssueProgressList: issueProgressListSchema,
	IssueProgressDetails: issueProgressDetailsSchema,
	IssueProgressSearchResult: issueProgressSearchResultSchema,
	// search filters
	IssueProgressSearchFilter: issueProgressSearchFilterSchema,
	IssueProgressSearchField: issueProgressSearchFieldSchema,
	IssueProgressSortField: issueProgressOrderByFieldSchema,
});
