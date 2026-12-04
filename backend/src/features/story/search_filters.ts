import {
	type InferFilterFieldMap,
	type InferOrderByMap,
	type InferSearchFieldMap,
} from "@database/search_filters/search_filter_builder";
import type { Static } from "elysia";

import { postsSearchFilterSchema } from "../posts/search_filters";

export const storySearchFilterSchema = postsSearchFilterSchema;

export type StorySearchFilterTSchema = typeof storySearchFilterSchema;
export type StorySearchFilter = Static<typeof storySearchFilterSchema>;

export type StoryOrderByMap = InferOrderByMap<StorySearchFilterTSchema>;
export type StoryFilterFieldMap = InferFilterFieldMap<StorySearchFilterTSchema>;
export type StorySearchQueryMap = InferSearchFieldMap<StorySearchFilterTSchema>;
