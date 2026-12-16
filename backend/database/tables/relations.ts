import { relations } from "drizzle-orm";

import { user } from "./auth";
import { issueCategories } from "./categories";
import { commentHelpfulVotes, issueComments, issueLikes, notifications } from "./engagement";
import { issueAttachments, issueCoReporters, issues, issueUpdates } from "./issues";
import { municipalities, wards } from "./locations";
import { officerJurisdictions, userProfiles } from "./users";

export const municipalitiesRelations = relations(municipalities, ({ many }) => ({
	wards: many(wards),
	residentProfiles: many(userProfiles),
	officerJurisdictions: many(officerJurisdictions),
	issues: many(issues),
}));

export const wardsRelations = relations(wards, ({ one, many }) => ({
	municipality: one(municipalities, {
		fields: [wards.municipalityId],
		references: [municipalities.id],
	}),
	residentProfiles: many(userProfiles),
	officerJurisdictions: many(officerJurisdictions),
	issues: many(issues),
}));

export const issueCategoriesRelations = relations(issueCategories, ({ many }) => ({
	issues: many(issues),
	officerJurisdictions: many(officerJurisdictions),
}));

export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
	user: one(user, {
		fields: [userProfiles.userId],
		references: [user.id],
	}),
	homeMunicipality: one(municipalities, {
		fields: [userProfiles.homeMunicipalityId],
		references: [municipalities.id],
	}),
	homeWard: one(wards, {
		fields: [userProfiles.homeWardId],
		references: [wards.id],
	}),
}));

export const officerJurisdictionsRelations = relations(officerJurisdictions, ({ one }) => ({
	user: one(user, {
		fields: [officerJurisdictions.userId],
		references: [user.id],
		relationName: "officerJurisdictionUser",
	}),
	assignedBy: one(user, {
		fields: [officerJurisdictions.assignedById],
		references: [user.id],
		relationName: "officerJurisdictionAssignedBy",
	}),
	municipality: one(municipalities, {
		fields: [officerJurisdictions.municipalityId],
		references: [municipalities.id],
	}),
	ward: one(wards, {
		fields: [officerJurisdictions.wardId],
		references: [wards.id],
	}),
	category: one(issueCategories, {
		fields: [officerJurisdictions.categoryId],
		references: [issueCategories.id],
	}),
}));

export const issuesRelations = relations(issues, ({ one, many }) => ({
	reporter: one(user, {
		fields: [issues.reporterId],
		references: [user.id],
	}),
	category: one(issueCategories, {
		fields: [issues.categoryId],
		references: [issueCategories.id],
	}),
	municipality: one(municipalities, {
		fields: [issues.municipalityId],
		references: [municipalities.id],
	}),
	ward: one(wards, {
		fields: [issues.wardId],
		references: [wards.id],
	}),
	coReporters: many(issueCoReporters),
	updates: many(issueUpdates),
	attachments: many(issueAttachments),
	likes: many(issueLikes),
	comments: many(issueComments),
	notifications: many(notifications),
}));

export const issueCoReportersRelations = relations(issueCoReporters, ({ one, many }) => ({
	issue: one(issues, {
		fields: [issueCoReporters.issueId],
		references: [issues.id],
	}),
	user: one(user, {
		fields: [issueCoReporters.userId],
		references: [user.id],
	}),
	attachments: many(issueAttachments),
}));

export const issueUpdatesRelations = relations(issueUpdates, ({ one, many }) => ({
	issue: one(issues, {
		fields: [issueUpdates.issueId],
		references: [issues.id],
	}),
	author: one(user, {
		fields: [issueUpdates.authorId],
		references: [user.id],
		relationName: "issueUpdateAuthor",
	}),
	reviewedBy: one(user, {
		fields: [issueUpdates.reviewedById],
		references: [user.id],
		relationName: "issueUpdateReviewer",
	}),
	attachments: many(issueAttachments),
	notifications: many(notifications),
}));

export const issueAttachmentsRelations = relations(issueAttachments, ({ one }) => ({
	issue: one(issues, {
		fields: [issueAttachments.issueId],
		references: [issues.id],
	}),
	coReport: one(issueCoReporters, {
		fields: [issueAttachments.coReportId],
		references: [issueCoReporters.id],
	}),
	issueUpdate: one(issueUpdates, {
		fields: [issueAttachments.issueUpdateId],
		references: [issueUpdates.id],
	}),
	uploader: one(user, {
		fields: [issueAttachments.uploaderId],
		references: [user.id],
	}),
}));

export const issueLikesRelations = relations(issueLikes, ({ one }) => ({
	issue: one(issues, {
		fields: [issueLikes.issueId],
		references: [issues.id],
	}),
	user: one(user, {
		fields: [issueLikes.userId],
		references: [user.id],
	}),
}));

export const issueCommentsRelations = relations(issueComments, ({ one, many }) => ({
	issue: one(issues, {
		fields: [issueComments.issueId],
		references: [issues.id],
	}),
	author: one(user, {
		fields: [issueComments.authorId],
		references: [user.id],
	}),
	parentComment: one(issueComments, {
		fields: [issueComments.parentCommentId],
		references: [issueComments.id],
		relationName: "commentReplies",
	}),
	replies: many(issueComments, {
		relationName: "commentReplies",
	}),
	helpfulVotes: many(commentHelpfulVotes),
}));

export const commentHelpfulVotesRelations = relations(commentHelpfulVotes, ({ one }) => ({
	comment: one(issueComments, {
		fields: [commentHelpfulVotes.commentId],
		references: [issueComments.id],
	}),
	user: one(user, {
		fields: [commentHelpfulVotes.userId],
		references: [user.id],
	}),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
	recipient: one(user, {
		fields: [notifications.recipientId],
		references: [user.id],
		relationName: "notificationRecipient",
	}),
	actor: one(user, {
		fields: [notifications.actorId],
		references: [user.id],
		relationName: "notificationActor",
	}),
	issue: one(issues, {
		fields: [notifications.issueId],
		references: [issues.id],
	}),
	issueUpdate: one(issueUpdates, {
		fields: [notifications.issueUpdateId],
		references: [issueUpdates.id],
	}),
}));
