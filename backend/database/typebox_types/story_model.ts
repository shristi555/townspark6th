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
const typeSchema = t.Literal(typeValue);

export const storyInsertSchema = buildPostInsertSchema(typeSchema);
export const storyUpdateSchema = buildPostUpdateSchema(typeSchema);
export const storySchema = buildPostSchema(typeSchema);
export const storySelfSelectSchema = buildPostSelfSelectSchema(typeSchema);

export const storyArraySchema = buildPostArraySchema(typeSchema);
export const storySelfSelectArraySchema = buildPostSelfSelectArraySchema(typeSchema);

export type StoryInsert = Static<typeof storyInsertSchema>;
export type StoryUpdate = Static<typeof storyUpdateSchema>;
export type Story = Static<typeof storySchema>;
export type StorySelfSelect = Static<typeof storySelfSelectSchema>;

export type StoryArray = Static<typeof storyArraySchema>;
export type StorySelfSelectArray = Static<typeof storySelfSelectArraySchema>;
