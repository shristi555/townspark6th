import Elysia, { t } from "elysia";

import { toggleLikeResponseSchema } from "./issue_like_models";
import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import { booleanIndicator, numericValue, userProfileSchema, type Infer } from "./utility_types";
import { baseInsertSchemaProperties, baseSelectSchemaProperties } from "./utility_types/crud_types";
import {
	buildUpdateSchema,
	listOfObject,
	Ref,
	withPagination,
} from "./utility_types/reference_utility";
import { optional, uuid } from "./utility_types/utility_models";

const issueCommentBodySchema = t.Object({
	body: t.String({
		minLength: 1,
		description: "The text of the comment",
		examples: ["This has been like this for months!"],
	}),
});

export const issueCommentInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		issueId: uuid("issue being commented on"),
		parentId: optional(uuid("parent comment, when this is a reply")),
		...issueCommentBodySchema.properties,
	},
	{
		$id: "IssueCommentInsertBody",
		description: "The payload to give when commenting on an issue, give parentId for replies",
	},
);

export type IssueCommentInsertBody = Infer<typeof issueCommentInsertSchema>;

/// only the text is editable, so update is built from the body-only schema
export const issueCommentUpdateSchema = buildUpdateSchema(
	t.Object(
		{ ...baseInsertSchemaProperties, ...issueCommentBodySchema.properties },
		{ $id: "IssueCommentBody" },
	),
	{ $id: "IssueCommentUpdateBody", title: "IssueCommentUpdateBody" },
);
export type IssueCommentUpdateBody = Infer<typeof issueCommentUpdateSchema>;

export const issueCommentSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		issueId: uuid("issue being commented on"),
		userId: t.String({ description: "The id of the commenter" }),
		parentId: optional(uuid("parent comment")),
		...issueCommentBodySchema.properties,

		totalLikes: numericValue({
			description: "The number of likes in this comment",
		}),
		isLiked: booleanIndicator("Weather the current user have liked this comment or not"),
		author: Ref(userProfileSchema),
	},
	{ $id: "IssueComment", description: "A comment or reply on an issue" },
);
export type IssueComment = Infer<typeof issueCommentSchema>;

export const issueCommentListSchema = listOfObject(issueCommentSchema);

export const issueCommentDetailsSchema = t.Object(
	{
		...issueCommentSchema.properties,
		replies: Ref(issueCommentListSchema),
	},
	{
		$id: "IssueCommentDetails",
		description: "A comment together with all of its replies",
	},
);
export type IssueCommentDetails = Infer<typeof issueCommentDetailsSchema>;

export const issueCommentDetailsListSchema = listOfObject(issueCommentDetailsSchema);

export const issueCommentSearchResultSchema = withPagination(issueCommentDetailsSchema);
export type IssueCommentSearchResult = Infer<typeof issueCommentSearchResultSchema>;

export const issueCommentSearchFields = ["body"] as const;
export type IssueCommentSearchFields = (typeof issueCommentSearchFields)[number];

export const issueCommentOrderByFields = ["created_at"] as const;
export type IssueCommentOrderByFields = (typeof issueCommentOrderByFields)[number];

export const issueCommentSearchFieldSchema = buildSearchFieldEnum(issueCommentSearchFields, {
	itemName: "issueComment",
});

export const issueCommentOrderByFieldSchema = buildOrderByFieldEnum(issueCommentOrderByFields, {
	itemName: "issueComment",
});

export const issueCommentSearchFilterSchema = buildSearchFilterSchema({
	itemName: "issueComment",
	searchFields: issueCommentSearchFieldSchema,
	orderByFields: issueCommentOrderByFieldSchema,
	queryExamples: ["potholes"],
});
export type IssueCommentSearchFilter = Infer<typeof issueCommentSearchFilterSchema>;
export type IssueCommentSearchFilterTSchema = typeof issueCommentSearchFilterSchema;

export const issueCommentElysiaModels = new Elysia({
	name: "issue-comment-models",
}).model({
	IssueCommentInsertBody: issueCommentInsertSchema,
	IssueCommentUpdateBody: issueCommentUpdateSchema,
	IssueComment: issueCommentSchema,
	IssueCommentList: issueCommentListSchema,
	IssueCommentDetails: issueCommentDetailsSchema,
	IssueCommentDetailsList: issueCommentDetailsListSchema,
	IssueCommentDetailsSearchResult: issueCommentSearchResultSchema,
	// search filters
	IssueCommentSearchFilter: issueCommentSearchFilterSchema,
	IssueCommentSearchField: issueCommentSearchFieldSchema,
	IssueCommentSortField: issueCommentOrderByFieldSchema,
	IssueCommentLikeResponse: toggleLikeResponseSchema,
});
