import { relations } from "drizzle-orm";

import { account, session, user } from "./auth";
import { issueCategories } from "./categories";
import { issueCommentLikes, issueComments, issueLikes, issues, issueUpdates } from "./issues";
import { municipalities, wards } from "./locations";

export const userRelations = relations(user, ({ many }) => ({
	sessions: many(session),
	accounts: many(account),
	reportedIssues: many(issues),
	issueUpdates: many(issueUpdates),
	issueLikes: many(issueLikes),
	issueComments: many(issueComments),
	issueCommentLikes: many(issueCommentLikes),
}));

export const issueCategoryRelations = relations(issueCategories, ({ many }) => ({
	issues: many(issues),
}));

export const municipalityRelations = relations(municipalities, ({ many }) => ({
	wards: many(wards),
	issues: many(issues),
}));

export const wardRelations = relations(wards, ({ one }) => ({
	municipality: one(municipalities, {
		fields: [wards.municipalityId],
		references: [municipalities.id],
	}),
}));

export const issueRelations = relations(issues, ({ one, many }) => ({
	reporter: one(user, { fields: [issues.reporterId], references: [user.id] }),
	category: one(issueCategories, {
		fields: [issues.categoryId],
		references: [issueCategories.id],
	}),
	municipality: one(municipalities, {
		fields: [issues.municipalityId],
		references: [municipalities.id],
	}),
	updates: many(issueUpdates),
	likes: many(issueLikes),
	comments: many(issueComments),
}));

export const issueUpdateRelations = relations(issueUpdates, ({ one }) => ({
	issue: one(issues, { fields: [issueUpdates.issueId], references: [issues.id] }),
	author: one(user, { fields: [issueUpdates.authorId], references: [user.id] }),
}));

export const issueLikeRelations = relations(issueLikes, ({ one }) => ({
	issue: one(issues, { fields: [issueLikes.issueId], references: [issues.id] }),
	user: one(user, { fields: [issueLikes.userId], references: [user.id] }),
}));

export const issueCommentRelations = relations(issueComments, ({ one, many }) => ({
	issue: one(issues, { fields: [issueComments.issueId], references: [issues.id] }),
	author: one(user, { fields: [issueComments.userId], references: [user.id] }),
	parent: one(issueComments, {
		fields: [issueComments.parentId],
		references: [issueComments.id],
		relationName: "replies",
	}),
	replies: many(issueComments, { relationName: "replies" }),
	likes: many(issueCommentLikes),
}));

export const issueCommentLikeRelations = relations(issueCommentLikes, ({ one }) => ({
	comment: one(issueComments, {
		fields: [issueCommentLikes.commentId],
		references: [issueComments.id],
	}),
	user: one(user, { fields: [issueCommentLikes.userId], references: [user.id] }),
}));
