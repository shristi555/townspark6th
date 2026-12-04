import { possiblePostTypes } from "@database/typebox_types/enums_possible_values";
import { relations, sql } from "drizzle-orm";

import { index, jsonb, pgEnum, pgTable, primaryKey, text } from "../core";
import { user } from "./auth";
import {
	createLikeableEntityColumns,
	createLikesTableColumns,
	searchableEntityColumns,
	timeStampColumns,
} from "./utils";

export const postTypeEnum = pgEnum("post_type", possiblePostTypes);

export const postsTable = pgTable(
	"posts",
	{
		...timeStampColumns,
		...createLikeableEntityColumns(),
		...searchableEntityColumns,

		authorId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

		postType: postTypeEnum("type").default("story").notNull(),
		title: text("title").notNull(),
		content: text("content").notNull(),

		images: jsonb("image_urls").$type<string[]>().default([]).notNull(),
	},
	(t) => [
		index("posts_user_id_idx").on(t.authorId),
		index("posts_fts_idx").using(
			"gin",
			sql`to_tsvector('english', coalesce(${t.title}, '') || ' ' || coalesce(${t.content}, ''))`,
		),
		index("posts_title_idx").on(t.title),
	],
);

export const postLikes = pgTable(
	"post_likes",
	{
		...timeStampColumns,
		...createLikesTableColumns(() => postsTable.id),
	},
	(t) => [primaryKey({ columns: [t.entityId, t.userId] })],
);

export const postsRelations = relations(postsTable, ({ one, many }) => ({
	author: one(user, {
		fields: [postsTable.authorId],
		references: [user.id],
	}),
	likes: many(postLikes),
}));

export const postLikesRelations = relations(postLikes, ({ one }) => ({
	post: one(postsTable, {
		fields: [postLikes.entityId],
		references: [postsTable.id],
	}),
	user: one(user, {
		fields: [postLikes.userId],
		references: [user.id],
	}),
}));
