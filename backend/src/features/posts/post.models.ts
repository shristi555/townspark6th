import {
    postsArraySchema,
    postsInsertSchema,
    postsSchema,
    postsUpdateSchema,
} from "@database/typebox_types/posts_model";
import Elysia from "elysia";
import { postsSearchFilterSchema } from "./search_filters";

export const postServiceModels = new Elysia()
  .model("postInsert", postsInsertSchema)
  .model("postUpdate", postsUpdateSchema)
  .model("postSearchFilter", postsSearchFilterSchema)
  .model("postSelect", postsSchema)
  .model("postSelectAll", postsArraySchema);
