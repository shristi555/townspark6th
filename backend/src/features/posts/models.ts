import {
	postsInsertSchema,
	postsUpdateSchema,
	postsSchema,
	postsArraySchema,
	postsSelfSelectSchema,
} from "@database/typebox_types/posts_model";
import Elysia from "elysia";

import { postsSearchFilterSchema } from "./search_filters";

export const PostsServiceModels = new Elysia()
	.model("PostsInsert", postsInsertSchema)
	.model("PostsUpdate", postsUpdateSchema)
	.model("PostsSelect", postsSchema)
	.model("PostsSelfSelect", postsSelfSelectSchema)
	.model("PostsArray", postsArraySchema)
	.model("PostsSearchFilter", postsSearchFilterSchema);
