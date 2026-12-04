import {
	photosInsertSchema,
	photosUpdateSchema,
	photosSchema,
	photosArraySchema,
	photosSelfSelectSchema,
} from "@database/typebox_types/photos_model";
import Elysia from "elysia";

import { photosSearchFilterSchema } from "./search_filters";

export const PhotosServiceModels = new Elysia()
	.model("PhotosInsert", photosInsertSchema)
	.model("PhotosUpdate", photosUpdateSchema)
	.model("PhotosSelect", photosSchema)
	.model("PhotosSelfSelect", photosSelfSelectSchema)
	.model("PhotosArray", photosArraySchema)
	.model("PhotosSearchFilter", photosSearchFilterSchema);
