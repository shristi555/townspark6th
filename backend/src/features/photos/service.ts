import { postsTable } from "@database/tables";
import type { Photos, PhotosArray, PhotosSelfSelect } from "@database/typebox_types/photos_model";
import { type SQL, eq } from "drizzle-orm";

import { _PostService } from "../posts/service";

export class _PhotosService extends _PostService<Photos, PhotosSelfSelect, PhotosArray> {
	override getBaseConditions(): (SQL | undefined)[] {
		return [eq(postsTable.postType, "photo")];
	}
}

export const PhotosService = new _PhotosService();
