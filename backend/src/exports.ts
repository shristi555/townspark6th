import Elysia from "elysia";

import { PhotosRoutesController } from "./features/photos/routes";
import { PostsRoutesController } from "./features/posts/routes";
import { StoryRoutesController } from "./features/story/routes";
export const mainRoutesController = new Elysia()
	.use(StoryRoutesController)
	.use(PhotosRoutesController)
	.use(PostsRoutesController);	