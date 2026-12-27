import Elysia from "elysia";

import { adminElysiaModels } from "./admin_models";
import { categoryElysiaModels } from "./category_models";
import { enumElysiaModels } from "./enums";
import { issueCommentElysiaModels } from "./issue_comment_models";
import { issueLikeElysiaModels } from "./issue_like_models";
import { issueElysiaModels } from "./issue_models";
import { issueProgressElysiaModels } from "./issue_progress_models";
import { locationElysiaModels } from "./location_models";
import { profileElysiaModels } from "./profile_models";
import { elysiaUtilityModels } from "./utility_types";

export const elysiaModels = new Elysia({
	name: "all-models",
})
	.use(elysiaUtilityModels)
	.use(enumElysiaModels)
	.use(categoryElysiaModels)
	.use(locationElysiaModels)
	.use(issueProgressElysiaModels)
	.use(issueCommentElysiaModels)
	.use(issueLikeElysiaModels)
	.use(issueElysiaModels)
	.use(profileElysiaModels)
	.use(adminElysiaModels);
