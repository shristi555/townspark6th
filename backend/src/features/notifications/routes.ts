import { Elysia } from "elysia";

import { globalErrorHandler } from "@/error_handler";
import { onlyLoggedProtection } from "@/route-macros/auth-macro";

import { NotificationModels } from "./models";
import { NotificationsService } from "./service";

export const NotificationsRoutesController = new Elysia({
	name: "notifications-routes",
	prefix: "/notifications",
	tags: ["Notifications"],
})
	.use(globalErrorHandler)
	.use(NotificationModels)
	.use(onlyLoggedProtection)
	.get(
		"/",
		async ({ query, user, status }) => {
			const result = await NotificationsService.listForUser(user.id, query);
			return status(200, result);
		},
		{
			query: "NotificationQuery",
			response: { 200: "NotificationListResponse" },
			detail: {
				summary: "List user notifications",
				description: "Returns paginated in-app notifications and unread count for the authenticated user.",
			},
		},
	)
	.post(
		"/mark-read",
		async ({ body, user, status }) => {
			const result = await NotificationsService.markRead(user.id, body);
			return status(200, result);
		},
		{
			body: "MarkNotificationsReadBody",
			response: { 200: "MarkNotificationsReadResponse" },
			detail: {
				summary: "Mark notifications as read",
				description: "Marks specific notifications or all unread notifications as read.",
			},
		},
	);
