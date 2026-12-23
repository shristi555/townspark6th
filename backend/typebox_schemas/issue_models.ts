import Elysia, { t } from "elysia";

import { issueCategorySchema } from "./category_models";
import { issueStatusSchema } from "./enums";
import { issueCommentDetailsListSchema } from "./issue_comment_models";
import { issueProgressListSchema } from "./issue_progress_models";
import { municipalitySchema } from "./location_models";
import {
    buildOrderByFieldEnum,
    buildSearchFieldEnum,
    buildSearchFilterSchema,
} from "./search_filters";
import {
    baseInsertSchemaProperties,
    baseSelectSchemaProperties,
    booleanIndicator,
    buildUpdateSchema,
    latLongSchema,
    listOfObject,
    multipleImageInsert,
    multipleImageSelect,
    numericValue,
    Ref,
    userProfileSchema,
    uuid,
    withPagination,
    type Infer,
} from "./utility_types";

const baseIssueSchema = t.Object({
	categoryId: uuid("identification of category"),
	municipalityId: uuid("identification of municipality"),

	location: Ref(latLongSchema),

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

		isLiked: booleanIndicator("weather this particular issue is liked by current user or not"),
		/// following are the fields obtained after joins
		/// available for just select queries
		category: Ref(issueCategorySchema),
		reporter: Ref(userProfileSchema),
		municipality: Ref(municipalitySchema),
	},
	{ $id: "Issue", description: "An issue reported by a citizen" },
);

export type Issue = Infer<typeof issueSchema>;

export const issueListSchema = listOfObject(issueSchema);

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
		updates: Ref(issueProgressListSchema),
		// relatedIssues: Ref(issueListSchema),
		comments: Ref(issueCommentDetailsListSchema),
	},
	{
		$id: "IssueDetails",
		description: "An issue with its progress, comments and related issues",
	},
);

export type IssueDetails = Infer<typeof issueDetailsSchema>;

export const issueSearchFields = ["name", "category"] as const;
export type IssueSearchFields = (typeof issueSearchFields)[number];

export const issueOrderByFields = ["name", "category"] as const;
export type IssueOrderByFields = (typeof issueOrderByFields)[number];

export const issueSearchFieldSchema = buildSearchFieldEnum(issueSearchFields, {
	itemName: "issue",
});

export const issueOrderByFieldSchema = buildOrderByFieldEnum(issueOrderByFields, {
	itemName: "issue",
});

export const issueSearchFilterSchema = buildSearchFilterSchema({
	itemName: "issue",
	searchFields: issueSearchFieldSchema,
	orderByFields: issueOrderByFieldSchema,
});
export type IssueSearchFilter = Infer<typeof issueSearchFilterSchema>;
export type IssueSearchFilterTSchema = typeof issueSearchFilterSchema;

export const issueElysiaModels = new Elysia({
	name: "issue-models",
}).model({
	IssueInsertBody: issueInsertSchema,
	IssueUpdateBody: issueUpdateSchema,
	Issue: issueSchema,
	IssueList: issueListSchema,
	IssueDetails: issueDetailsSchema,
	IssueSearchResult: issueSearchResultSchema,

	// search filters
	IssueSearchFilter: issueSearchFilterSchema,
	IssueSearchField: issueSearchFieldSchema,
	IssueSortField: issueOrderByFieldSchema,
});
