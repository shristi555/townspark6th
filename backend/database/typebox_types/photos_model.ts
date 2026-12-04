import { type Static, t } from "elysia";

import type { PostType } from "./enums_possible_values";
import {
    buildPostArraySchema,
    buildPostInsertSchema,
    buildPostSchema,
    buildPostSelfSelectArraySchema,
    buildPostSelfSelectSchema,
    buildPostUpdateSchema,
} from "./posts_model_utils/builder";

const typeValue: PostType = "story";
const typeSchema = t.UnionEnum(["photo"]);

export const photosInsertSchema = buildPostInsertSchema(typeSchema);
export const photosUpdateSchema = buildPostUpdateSchema(typeSchema);
export const photosSchema = buildPostSchema(typeSchema);
export const photosSelfSelectSchema = buildPostSelfSelectSchema(typeSchema);

export const photosArraySchema = buildPostArraySchema(typeSchema);
export const photosSelfSelectArraySchema = buildPostSelfSelectArraySchema(typeSchema);

export type PhotosInsert = Static<typeof photosInsertSchema>;
export type PhotosUpdate = Static<typeof photosUpdateSchema>;
export type Photos = Static<typeof photosSchema>;
export type PhotosSelfSelect = Static<typeof photosSelfSelectSchema>;

export type PhotosArray = Static<typeof photosArraySchema>;
export type PhotosSelfSelectArray = Static<typeof photosSelfSelectArraySchema>;
