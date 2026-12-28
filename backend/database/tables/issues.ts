import {
	boolean,
	getBaseColumns,
	getTimeStampColumns,
	index,
	integer,
	json,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uuid,
	varchar,
	type AnyColumn,
} from "@orm/core";
import { geometry } from "@orm/geometry-types";

import { user } from "./auth";
import { issueCategories } from "./categories";
import { issueStatusEnum, updateReviewEnum } from "./enums";
import { municipalities } from "./locations";

export const issues = pgTable(
	"issues",
	{
		...getBaseColumns(),
		reporterId: text("reporter_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		categoryId: uuid("category_id")
			.notNull()
			.references(() => issueCategories.id, { onDelete: "restrict" }),
		municipalityId: uuid("municipality_id").references(() => municipalities.id, {
			onDelete: "restrict",
		}),

		name: varchar("name", { length: 200 }).notNull(),
		description: text("description").notNull(),
		images: json("images").$type<string[]>().notNull().default([]),
		location: geometry("location").notNull(),

		status: issueStatusEnum("status").notNull().default("pending"),

		// denormalized counters
		likesCount: integer("likes_count").notNull().default(0),
		commentsCount: integer("comments_count").notNull().default(0),

		// soft-delete fields
		isDeleted: boolean("is_deleted").notNull().default(false),
		deleteReason: text("delete_reason"),
		deletedAt: timestamp("deleted_at", { withTimezone: true }),
		deletedBy: text("deleted_by").references(() => user.id, { onDelete: "set null" }),
	},
	(t) => [
		index("idx_issues_feed").on(t.createdAt),
		index("idx_issues_category").on(t.categoryId),
		index("idx_issues_is_deleted").on(t.isDeleted),
	],
);

export type IssueDbInsert = typeof issues.$inferInsert;
export type IssueDbSelect = typeof issues.$inferSelect;
export type IssueDbUpdate = Partial<IssueDbInsert>;

/**
 * Progress updates. Owner/admin updates are inserted as `approved`;
 * other users' requests are inserted as `pending` until an admin reviews them.
 */
export const issueUpdates = pgTable(
	"issue_updates",
	{
		...getBaseColumns(),
		issueId: uuid("issue_id")
			.notNull()
			.references(() => issues.id, { onDelete: "cascade" }),
		authorId: text("author_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		title: varchar("title", { length: 200 }).notNull(),
		description: text("description").notNull(),
		proofImages: json("proof_images").$type<string[]>(),
		newStatus: issueStatusEnum("new_status").notNull(),
		review: updateReviewEnum("review").notNull().default("approved"),
		reviewReason: text("review_reason"),
	},
	(t) => [index("idx_issue_updates_issue").on(t.issueId, t.createdAt)],
);

export type IssueUpdateDbInsert = typeof issueUpdates.$inferInsert;
export type IssueUpdateDbSelect = typeof issueUpdates.$inferSelect;
export type IssueUpdateDbUpdate = Partial<IssueUpdateDbInsert>;

/** One like per user per issue. */
export const issueLikes = pgTable(
	"issue_likes",
	{
		issueId: uuid("issue_id")
			.notNull()
			.references(() => issues.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: getTimeStampColumns().createdAt,
	},
	(t) => [primaryKey({ columns: [t.issueId, t.userId] })],
);

export type IssueLikeDbInsert = typeof issueLikes.$inferInsert;
export type IssueLikeDbSelect = typeof issueLikes.$inferSelect;
export type IssueLikeDbUpdate = Partial<IssueLikeDbInsert>;

/** `parentId` null → top-level comment, otherwise a reply. */
export const issueComments = pgTable(
	"issue_comments",
	{
		...getBaseColumns(),
		issueId: uuid("issue_id")
			.notNull()
			.references(() => issues.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		parentId: uuid("parent_id").references((): AnyColumn => issueComments.id, {
			onDelete: "cascade",
		}),
		body: text("body").notNull(),
	},
	(t) => [index("idx_issue_comments_issue").on(t.issueId, t.parentId)],
);

export type IssueCommentDbInsert = typeof issueComments.$inferInsert;
export type IssueCommentDbSelect = typeof issueComments.$inferSelect;
export type IssueCommentDbUpdate = Partial<IssueCommentDbInsert>;

/** One like per user per comment. */
export const issueCommentLikes = pgTable(
	"issue_comment_likes",
	{
		commentId: uuid("comment_id")
			.notNull()
			.references(() => issueComments.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: getTimeStampColumns().createdAt,
	},
	(t) => [primaryKey({ columns: [t.commentId, t.userId] })],
);

export type IssueCommentLikeDbInsert = typeof issueCommentLikes.$inferInsert;
export type IssueCommentLikeDbSelect = typeof issueCommentLikes.$inferSelect;
export type IssueCommentLikeDbUpdate = Partial<IssueCommentLikeDbInsert>;
