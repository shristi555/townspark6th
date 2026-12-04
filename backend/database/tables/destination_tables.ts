import { relations } from "drizzle-orm";

import { index, pgTable, primaryKey, unique } from "../core";
import { user } from "./auth";
import {
	adminProvidedColumns,
	createLikeableEntityColumns,
	createLikesTableColumns,
	searchableEntityColumns,
	timeStampColumns,
	tripColumns,
} from "./utils";

export const destinations = pgTable(
	"destinations",
	{
		...timeStampColumns,
		...tripColumns,
		...createLikeableEntityColumns(),
		...searchableEntityColumns,
		...adminProvidedColumns,
	},
	(table) => [
		index("destinations_name_idx").on(table.name),
		// index("destinations_coordinate_gist_idx").using("gist", table.coordinate), coordinate is removed
	],
);

export const destinationLikes = pgTable(
	"destination_likes",
	{
		...createLikesTableColumns(() => destinations.id),

		...timeStampColumns,
	},
	(table) => [
		primaryKey({ columns: [table.entityId, table.userId] }),
		index("destination_likes_destination_id_idx").on(table.entityId),
		index("destination_likes_user_id_idx").on(table.userId),
		unique("destination_likes_destination_user_unique").on(table.entityId, table.userId),
	],
);

// Relations
export const destinationRelations = relations(destinations, ({ many }) => ({
	likes: many(destinationLikes),
}));

export const destinationLikesRelations = relations(destinationLikes, ({ one }) => ({
	destination: one(destinations, {
		fields: [destinationLikes.entityId],
		references: [destinations.id],
	}),
	user: one(user, {
		fields: [destinationLikes.userId],
		references: [user.id],
	}),
}));
