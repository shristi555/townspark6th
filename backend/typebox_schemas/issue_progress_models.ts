import Elysia, { t } from "elysia";

import { issueStatusSchema, reviewStatusSchema } from "./enums";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	listOfObject,
	multipleImageInsert,
	multipleImageSelect,
	optional,
	uuid,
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

export const issueProgressSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		...baseIssueProgressSchema.properties,
		authorId: t.String({ description: "The id of the user who submitted this update" }),
		review: reviewStatusSchema,
		proofImages: optional(multipleImageSelect("proof of progress")),
	},
	{ $id: "IssueProgress", description: "A progress update of an issue" },
);
export type IssueProgress = Infer<typeof issueProgressSchema>;

export const issueProgressListSchema = listOfObject(issueProgressSchema);

export const issueProgressElysiaModels = new Elysia({
	name: "issue-progress-models",
}).model({
	IssueProgressInsertBody: issueProgressInsertSchema,
	IssueProgress: issueProgressSchema,
	IssueProgressList: issueProgressListSchema,
});
