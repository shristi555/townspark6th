import { boolean, integer, jsonArray, text, timestamp, uuid } from "@database/core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";

import { user } from "./auth";

export const timeStampColumns = {
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull(),
} as const;

export function createLikeableEntityColumns() {
	return {
		id: uuid("id").primaryKey().defaultRandom().notNull(),
		totalLikes: integer("total_likes").default(0).notNull(),
		isDeleted: boolean("is_deleted").notNull().default(false),
		deleteReason: text("delete_reason"),
	};
}

type EntityColumn = AnyPgColumn | AnySQLiteColumn;

export function createLikesTableColumns(getEntityId: () => EntityColumn) {
	return {
		// @ts-expect-error: this is generic function and currently it accepts just sqlite in dev environment, so passing pg column is not allowed but it is safe in runtime
		entityId: uuid("entity_id").notNull().references(getEntityId, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
	};
}

export const searchableEntityColumns = {
	searchTags: jsonArray("search_tags").$type<string[]>().default([]).notNull(),
};

export const adminProvidedColumns = {
	isFeatured: boolean("is_featured").default(false).notNull(),
};
