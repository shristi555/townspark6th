import {
	markNotificationsReadBodySchema,
	markNotificationsReadResponseSchema,
	notificationListResponseSchema,
	notificationQuerySchema,
} from "@database/typebox_types/engagement_model";
import { Elysia } from "elysia";

export const NotificationModels = new Elysia({ name: "notification-models" })
	.model("NotificationQuery", notificationQuerySchema)
	.model("NotificationListResponse", notificationListResponseSchema)
	.model("MarkNotificationsReadBody", markNotificationsReadBodySchema)
	.model("MarkNotificationsReadResponse", markNotificationsReadResponseSchema);
