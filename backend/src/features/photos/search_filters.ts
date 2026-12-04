import {
	type InferFilterFieldMap,
	type InferOrderByMap,
	type InferSearchFieldMap,
} from "@database/search_filters/search_filter_builder";
import type { Static } from "elysia";

import { postsSearchFilterSchema } from "../posts/search_filters";

export const photosSearchFilterSchema = postsSearchFilterSchema;

export type PhotosSearchFilterTSchema = typeof photosSearchFilterSchema;
export type PhotosSearchFilter = Static<typeof photosSearchFilterSchema>;

export type PhotosOrderByMap = InferOrderByMap<PhotosSearchFilterTSchema>;
export type PhotosFilterFieldMap = InferFilterFieldMap<PhotosSearchFilterTSchema>;
export type PhotosSearchQueryMap = InferSearchFieldMap<PhotosSearchFilterTSchema>;
