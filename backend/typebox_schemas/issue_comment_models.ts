import { t } from "elysia";

import type { Infer } from "./utility_types";
import { baseInsertSchemaProperties, baseSelectSchemaProperties } from "./utility_types/crud_types";
import { buildUpdateSchema, Ref, withPagination } from "./utility_types/reference_utility";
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
	},
	{ $id: "IssueComment", description: "A comment or reply on an issue" },
);
export type IssueComment = Infer<typeof issueCommentSchema>;

export const issueCommentDetailsSchema = t.Object(
	{
		...issueCommentSchema.properties,
		replies: Ref(issueCommentSchema),
	},
	{
		$id: "IssueCommentDetails",
	},
);
export type IssueCommentDetails = Infer<typeof issueCommentDetailsSchema>;

export const issueCommentSearchSchema = withPagination(issueCommentDetailsSchema);
export type IssueCommentSearch = Infer<typeof issueCommentSearchSchema>;
