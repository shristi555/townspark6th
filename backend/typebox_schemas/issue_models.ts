import { t, type Static } from "elysia";

import { issueStatusSchema } from "./enums";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	buildUpdateSchema,
	multipleImageSelect,
	numericValue,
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

	name: t.String({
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

		images: t.Files({
			description: "The images of the issue",
		}),

		category: issueCategorySchema,
	},
	{
		$id: "IssueInsertBody",
		description: "The payload to give when creating a new issue",
	},
);
export type IssueInsertBody = Static<typeof issueInsertSchema>;

export const issueUpdateSchema = buildUpdateSchema(issueInsertSchema);
export type IssueUpdateBody = Static<typeof issueUpdateSchema>;

export const issueSelectSchema = t.Object({
	...baseSelectSchemaProperties,
	...baseIssueSchema.properties,

	status: issueStatusSchema,
	images: multipleImageSelect("issues"),

	likesCount: numericValue({
		description: "The total likes of this issue",
	}),
	commentsCount: numericValue({
		description: "The total comments of this issue",
	}),
});

export type Issue = Static<typeof issueSelectSchema>;
