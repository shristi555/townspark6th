import Elysia from "elysia";

import { CategoriesRoutesController } from "./features/categories/routes";
import { EngagementRoutesController } from "./features/engagement/routes";
import { IssuesRoutesController } from "./features/issues/routes";
import {
	LocationsRoutesController,
	MunicipalitiesRoutesController,
	WardsRoutesController,
} from "./features/locations/routes";
import { ModerationRoutesController } from "./features/moderation/routes";
import { NotificationsRoutesController } from "./features/notifications/routes";
import { JurisdictionsRoutesController, UsersRoutesController } from "./features/users/routes";

export const mainRoutesController = new Elysia()
	.use(MunicipalitiesRoutesController)
	.use(WardsRoutesController)
	.use(LocationsRoutesController)
	.use(CategoriesRoutesController)
	.use(UsersRoutesController)
	.use(JurisdictionsRoutesController)
	.use(IssuesRoutesController)
	.use(EngagementRoutesController)
	.use(ModerationRoutesController)
	.use(NotificationsRoutesController);
