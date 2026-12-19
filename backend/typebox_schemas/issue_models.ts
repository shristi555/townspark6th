import { t } from "elysia";

import { issueStatusSchema } from "./enums";
import { issueCommentDetailsSchema } from "./issue_comment_models";
import { issueProgressSchema } from "./issue_progress_models";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	buildUpdateSchema,
	latLongSchema,
	multipleImageInsert,
	multipleImageSelect,
	numericValue,
	Ref,
	userProfileSchema,
	uuid,
	withPagination,
	type Infer,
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
export type IssueCategory = Infer<typeof issueCategorySchema>;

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
export type IssueInsertBody = Infer<typeof issueInsertSchema>;

export const issueUpdateSchema = buildUpdateSchema(issueInsertSchema);
export type IssueUpdateBody = Infer<typeof issueUpdateSchema>;

export const issueSchema = t.Object(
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
		category: Ref(issueCategorySchema),
		reporter: Ref(userProfileSchema),
	},
	{ $id: "Issue", description: "An issue reported by a citizen" },
);

export type Issue = Infer<typeof issueSchema>;

export const issueSearchResultSchema = withPagination(issueSchema);
export type IssueSearchResult = Infer<typeof issueSearchResultSchema>;

/**
 * Details schema are special schemas which contains full details of the issues.
 * they have progress, category, comments and so on
 *
 * they are shown in the deficated details page and hence needs everything
 *
 *
 */
export const issueDetailsSchema = t.Object(
	{
		...issueSchema.properties,
		progress: Ref(issueProgressSchema),

		reletedIssues: Ref(
			t.Array(issueSchema, {
				default: [],
			}),
		),
		comments: Ref(issueCommentDetailsSchema),
	},
	{
		$id: "issueDetails",
	},
);

export type IssueDetails = Infer<typeof issueDetailsSchema>;
