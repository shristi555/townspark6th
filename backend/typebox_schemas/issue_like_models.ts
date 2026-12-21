import Elysia, { t } from "elysia";

import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import {
	booleanIndicator,
	listOfObject,
	numericValue,
	Ref,
	userProfileSchema,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

export const issueLikeSchema = t.Object(
	{
		issueId: uuid("issue that was liked"),
		userId: t.String({ description: "The id of the user who liked the issue" }),
		createdAt: t.Date({ description: "The time when the issue was liked" }),
	},
	{ $id: "IssueLike", description: "A like on an issue by a user" },
);
export type IssueLike = Infer<typeof issueLikeSchema>;

export const issueLikeListSchema = listOfObject(issueLikeSchema);

export const issueLikeDetailsSchema = t.Object(
	{
		...issueLikeSchema.properties,
		user: Ref(userProfileSchema),
	},
	{ $id: "IssueLikeDetails", description: "A like on an issue together with the user profile" },
);
export type IssueLikeDetails = Infer<typeof issueLikeDetailsSchema>;

export const issueLikeDetailsListSchema = listOfObject(issueLikeDetailsSchema);

export const issueLikeSearchResultSchema = withPagination(issueLikeDetailsSchema);
export type IssueLikeSearchResult = Infer<typeof issueLikeSearchResultSchema>;

export const issueLikeToggleResponseSchema = t.Object(
	{
		issueId: uuid("issue whose like was toggled"),
		isLiked: booleanIndicator("whether the issue is currently liked by the user"),
		likesCount: numericValue({
			description: "The updated total likes count of the issue",
		}),
	},
	{
		$id: "IssueLikeToggleResponse",
		description: "The result of toggling a like on an issue",
	},
);
export type IssueLikeToggleResponse = Infer<typeof issueLikeToggleResponseSchema>;

export const issueLikeStatusSchema = t.Object(
	{
		issueId: uuid("issue being checked"),
		isLiked: booleanIndicator("whether the current user has liked this issue"),
		likesCount: numericValue({
			description: "The total likes count of the issue",
		}),
	},
	{
		$id: "IssueLikeStatus",
		description: "The like status of an issue for the current user",
	},
);
export type IssueLikeStatus = Infer<typeof issueLikeStatusSchema>;

export const issueLikeSearchFields = ["user_name"] as const;
export type IssueLikeSearchFields = (typeof issueLikeSearchFields)[number];

export const issueLikeOrderByFields = ["created_at"] as const;
export type IssueLikeOrderByFields = (typeof issueLikeOrderByFields)[number];

export const issueLikeSearchFieldSchema = buildSearchFieldEnum(issueLikeSearchFields, {
	itemName: "issueLike",
});

export const issueLikeOrderByFieldSchema = buildOrderByFieldEnum(issueLikeOrderByFields, {
	itemName: "issueLike",
});

export const issueLikeSearchFilterSchema = buildSearchFilterSchema({
	itemName: "issueLike",
	searchFields: issueLikeSearchFieldSchema,
	orderByFields: issueLikeOrderByFieldSchema,
	queryExamples: ["John"],
});
export type IssueLikeSearchFilter = Infer<typeof issueLikeSearchFilterSchema>;
export type IssueLikeSearchFilterTSchema = typeof issueLikeSearchFilterSchema;

export const issueLikeElysiaModels = new Elysia({
	name: "issue-like-models",
}).model({
	IssueLike: issueLikeSchema,
	IssueLikeList: issueLikeListSchema,
	IssueLikeDetails: issueLikeDetailsSchema,
	IssueLikeDetailsList: issueLikeDetailsListSchema,
	IssueLikeDetailsSearchResult: issueLikeSearchResultSchema,
	IssueLikeToggleResponse: issueLikeToggleResponseSchema,
	IssueLikeStatus: issueLikeStatusSchema,
	// search filters
	IssueLikeSearchFilter: issueLikeSearchFilterSchema,
	IssueLikeSearchField: issueLikeSearchFieldSchema,
	IssueLikeOrderByField: issueLikeOrderByFieldSchema,
});
