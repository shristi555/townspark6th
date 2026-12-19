import { t, type Static } from "elysia";

import { issueStatusSchema, reviewStatusSchema } from "./enums";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	buildUpdateSchema,
	latLongSchema,
	multipleImageInsert,
	multipleImageSelect,
	numericValue,
	optional,
	userProfileSchema,
	uuid,
} from "./utility_types";

const issueCategorySchema = t.Object({
	id: t.String({
		format: "uuid",
	}),
	name: t.String({
		description: "The name of the category",
		examples: ["Plothole"],
	}),
});

const baseIssueSchema = t.Object({
	categoryId: uuid("identification of category"),
	location: latLongSchema,

	name: t.String({
		maxLength: 200,
		description: "The title of the issue,",
		examples: ["Plothole in itahari"],
	}),

	description: t.String({
		minLength: 100,
		description: "The details of the issue",
		examples: ["itahari is a beautiful city, but it has some issues"],
		error: "The issue must be atleast 100 characters long",
	}),
});

export const issueInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		...baseIssueSchema.properties,

		images: multipleImageInsert("for issue"),
	},
	{
		$id: "IssueInsertBody",
		description: "The payload to give when creating a new issue",
	},
);
export type IssueInsertBody = Static<typeof issueInsertSchema>;

export const issueUpdateSchema = buildUpdateSchema(issueInsertSchema);
export type IssueUpdateBody = Static<typeof issueUpdateSchema>;

export const issueSelectSchema = t.Object(
	{
	...baseSelectSchemaProperties,
	...baseIssueSchema.properties,

	reporterId: t.String({ description: "The id of the user who reported this issue" }),
	status: issueStatusSchema,
	images: multipleImageSelect("issues"),

	likesCount: numericValue({
		description: "The total likes of this issue",
	}),
	commentsCount: numericValue({
		description: "The total comments of this issue",
	}),

	/// following are the fields obtained after joins
	/// available for just select queries
	category: issueCategorySchema,
	reporter: userProfileSchema,
	},
	{ $id: "Issue", description: "An issue reported by a citizen" },
);

export type Issue = Static<typeof issueSelectSchema>;

/// ---------------- issue updates (progress reports) ----------------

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
		proofImages: multipleImageInsert("proof of progress"),
	},
	{
		$id: "IssueProgressInsertBody",
		description: "The payload to give when submitting a progress update on an issue",
	},
);
export type IssueProgressInsertBody = Static<typeof issueProgressInsertSchema>;

export const issueProgressSelectSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		...baseIssueProgressSchema.properties,
		authorId: t.String({ description: "The id of the user who submitted this update" }),
		review: reviewStatusSchema,
		proofImages: optional(multipleImageSelect("proof of progress")),
	},
	{ $id: "IssueProgress", description: "A progress update of an issue" },
);
export type IssueProgress = Static<typeof issueProgressSelectSchema>;

/// ---------------- issue comments ----------------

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
export type IssueCommentInsertBody = Static<typeof issueCommentInsertSchema>;

/// only the text is editable, so update is built from the body-only schema
export const issueCommentUpdateSchema = buildUpdateSchema(
	t.Object(
		{ ...baseInsertSchemaProperties, ...issueCommentBodySchema.properties },
		{ $id: "IssueCommentBody" },
	),
	{ $id: "IssueCommentUpdateBody", title: "IssueCommentUpdateBody" },
);
export type IssueCommentUpdateBody = Static<typeof issueCommentUpdateSchema>;

export const issueCommentSelectSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		issueId: uuid("issue being commented on"),
		userId: t.String({ description: "The id of the commenter" }),
		parentId: optional(uuid("parent comment")),
		...issueCommentBodySchema.properties,
	},
	{ $id: "IssueComment", description: "A comment or reply on an issue" },
);
export type IssueComment = Static<typeof issueCommentSelectSchema>;
