import { t, type Static } from "elysia";

import { issueStatusSchema } from "./enums";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	buildUpdateSchema,
	latLongSchema,
	multipleImageInsert,
	multipleImageSelect,
	numericValue,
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
