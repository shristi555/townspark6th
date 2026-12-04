import {
	storyInsertSchema,
	storyUpdateSchema,
	storySchema,
	storyArraySchema,
	storySelfSelectSchema,
} from "@database/typebox_types/story_model";
import Elysia from "elysia";

import { storySearchFilterSchema } from "./search_filters";

export const StoryServiceModels = new Elysia()
	.model("StoryInsert", storyInsertSchema)
	.model("StoryUpdate", storyUpdateSchema)
	.model("StorySelect", storySchema)
	.model("StorySelfSelect", storySelfSelectSchema)
	.model("StoryArray", storyArraySchema)
	.model("StorySearchFilter", storySearchFilterSchema);
