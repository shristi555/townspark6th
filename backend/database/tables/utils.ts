import { boolean, integer, jsonArray, jsonb, pgEnum, text, timestamp, uuid } from "@database/core";
import {
	possiblePaymentMethods,
	possiblePaymentStatus,
} from "@database/typebox_types/enums_possible_values";
import type {
	DayWiseSchedule,
	TripOverview,
	TripRoutes,
} from "@database/typebox_types/utility_types";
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

export const possiblePaymentStatusEnum = pgEnum("possible_payment_status", possiblePaymentStatus);
export const possiblePaymentMethodEnum = pgEnum("possible_payment_method", possiblePaymentMethods);

/**
 * These are the trip releted columns, that are found in all trip releted tables,
 * there are just, packages, and destinations that are trip releted tables
 */
export const tripColumns = {
	// basic info
	name: text("name").notNull(),
	description: text("description").notNull(),

	// overview and trip core details,
	overview: jsonb("overview").$type<TripOverview>().default({}).notNull(),
	schedule: jsonb("schedule").$type<DayWiseSchedule>().default([]).notNull(),
	routes: jsonb("routes").$type<TripRoutes>().default([]).notNull(),

	// image colums
	additionalImages: jsonb("additional_images").$type<string[]>().notNull(),
	featuredImage: text("feature_image_url").notNull(), // feature image is mandatory
};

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
