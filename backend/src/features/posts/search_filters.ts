import {
  type InferFilterFieldMap,
  type InferOrderByMap,
  type InferSearchFieldMap,
  makeSortFilterSchema,
  makeUnionEnum,
} from "@database/search_filters/search_filter_builder";
import type { Static } from "elysia";

const possiblePostSearchFields = ["title", "author"] as const;
const postOrderByOptions = ["createdAt", "title", "author", "likesCount"] as const;

const postFilterSchema = makeUnionEnum(possiblePostSearchFields);
const postOrderBySchema = makeUnionEnum(postOrderByOptions);

export const postsSearchFilterSchema = makeSortFilterSchema({
  searchFields: postFilterSchema,
  sortFields: postOrderBySchema,
  itemName: "posts",
  queryExamples: ["A post title", "An author name"],
});

export type PostsSearchFilterTSchema = typeof postsSearchFilterSchema;
export type PostsSearchFilter = Static<typeof postsSearchFilterSchema>;

export type PostsOrderByMap = InferOrderByMap<PostsSearchFilterTSchema>;
export type PostsFilterFieldMap = InferFilterFieldMap<PostsSearchFilterTSchema>;
export type PostsSearchQueryMap = InferSearchFieldMap<PostsSearchFilterTSchema>;
