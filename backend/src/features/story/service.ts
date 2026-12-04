import { postsTable } from "@database/tables";
import type { Story, StoryArray, StorySelfSelect } from "@database/typebox_types/story_model";
import { type SQL, eq } from "drizzle-orm";

import { _PostService } from "../posts/service";

class _StoryService extends _PostService<Story, StorySelfSelect, StoryArray> {
	override getBaseConditions(): (SQL | undefined)[] {
		return [eq(postsTable.postType, "story")];
	}
}

export const StoryService = new _StoryService();
