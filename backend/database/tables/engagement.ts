import { sql } from "drizzle-orm";
import {
	type AnyPgColumn,
	boolean,
	check,
	index,
	integer,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { notificationTypeEnum } from "./enums";
import { issues, issueUpdates } from "./issues";
import { timeStampColumns } from "./utils";

export const issueLikes = pgTable(
	"issue_likes",
	{
		issueId: uuid("issue_id")
			.notNull()
			.references(() => issues.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at", { precision: 6, withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.issueId, table.userId] }),
		index("idx_issue_likes_user").on(table.userId, sql`${table.createdAt} DESC`),
	],
);

export const issueComments = pgTable(
	"issue_comments",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		issueId: uuid("issue_id")
			.notNull()
			.references(() => issues.id, { onDelete: "cascade" }),
		authorId: text("author_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		parentCommentId: uuid("parent_comment_id").references((): AnyPgColumn => issueComments.id, {
			onDelete: "cascade",
		}),
		body: text("body").notNull(),
		isOfficialNotice: boolean("is_official_notice").notNull().default(false),
		helpfulCount: integer("helpful_count").notNull().default(0),
		deletedAt: timestamp("deleted_at", { precision: 6, withTimezone: true }),
		...timeStampColumns,
	},
	(table) => [
		index("idx_issue_comments_issue_active")
			.on(table.issueId, sql`${table.createdAt} ASC`)
			.where(sql`${table.deletedAt} IS NULL`),
		index("idx_issue_comments_author").on(table.authorId, sql`${table.createdAt} DESC`),
		check("chk_issue_comments_body_non_empty", sql`char_length(trim(${table.body})) > 0`),
		check("chk_issue_comments_helpful_non_neg", sql`${table.helpfulCount} >= 0`),
	],
);

export const commentHelpfulVotes = pgTable(
	"comment_helpful_votes",
	{
		commentId: uuid("comment_id")
			.notNull()
			.references(() => issueComments.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at", { precision: 6, withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.commentId, table.userId] }),
		index("idx_comment_helpful_votes_user").on(table.userId),
	],
);

export const notifications = pgTable(
	"notifications",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		recipientId: text("recipient_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
		issueId: uuid("issue_id").references(() => issues.id, { onDelete: "cascade" }),
		issueUpdateId: uuid("issue_update_id").references(() => issueUpdates.id, {
			onDelete: "cascade",
		}),
		notificationType: notificationTypeEnum("notification_type").notNull(),
		title: varchar("title", { length: 160 }).notNull(),
		body: text("body"),
		readAt: timestamp("read_at", { precision: 6, withTimezone: true }),
		createdAt: timestamp("created_at", { precision: 6, withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("idx_notifications_recipient_unread")
			.on(table.recipientId, sql`${table.createdAt} DESC`)
			.where(sql`${table.readAt} IS NULL`),
		index("idx_notifications_recipient_all").on(
			table.recipientId,
			sql`${table.createdAt} DESC`,
		),
	],
);
