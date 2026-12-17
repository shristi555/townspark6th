import type { Static } from "elysia";
import { t } from "elysia";

import { notificationTypeSchema } from "./enums";
import { authorSchema } from "./user_model";
import { paginationProperties, paginationRequestProperties, uuid } from "./utility_types";

const commentBodyField = t.String({
	minLength: 1,
	maxLength: 2000,
	description: "Public neighborhood observation or official municipal notice text",
	examples: [
		"Water supply was briefly shut off this morning while crews inspected the junction.",
	],
});

// ---------------------------------------------------------------------------
// Issue Likes
// ---------------------------------------------------------------------------

export const issueLikeSchema = t.Object(
	{
		issueId: uuid("Liked civic issue identifier"),
		userId: t.String({ description: "User identifier who liked the issue" }),
		createdAt: t.Date(),
	},
	{ description: "Join record representing a citizen upvote on a civic issue" },
);

export const toggleIssueLikeResponseSchema = t.Object(
	{
		issueId: uuid("Civic issue identifier whose like state was toggled"),
		isLiked: t.Boolean({
			description: "Whether the authenticated user currently likes this issue",
			examples: [true, false],
		}),
		likesCount: t.Integer({
			minimum: 0,
			description: "Updated total like count for the issue",
			examples: [47],
		}),
	},
	{ description: "Response returned after toggling a like on a civic issue" },
);

// ---------------------------------------------------------------------------
// Issue Comments & Helpful Votes
// ---------------------------------------------------------------------------

export const commentHelpfulVoteSchema = t.Object(
	{
		commentId: uuid("Comment identifier marked as helpful"),
		userId: t.String({ description: "User identifier who voted the comment helpful" }),
		createdAt: t.Date(),
	},
	{ description: "Join record representing a helpful vote on an issue comment" },
);

export const toggleCommentHelpfulResponseSchema = t.Object(
	{
		commentId: uuid("Comment identifier whose helpful vote was toggled"),
		isHelpful: t.Boolean({
			description: "Whether the authenticated user currently marks this comment as helpful",
			examples: [true, false],
		}),
		helpfulCount: t.Integer({
			minimum: 0,
			description: "Updated total helpful vote count on the comment",
			examples: [19],
		}),
	},
	{ description: "Response returned after toggling a helpful vote on a comment" },
);

export const issueCommentSchema = t.Object(
	{
		id: uuid("Unique identifier of the issue comment"),
		issueId: uuid("Parent civic issue identifier"),
		authorId: t.String({ description: "User identifier of the comment author" }),
		parentCommentId: t.Nullable(
			uuid("Parent comment identifier if this comment is a threaded reply"),
		),
		body: commentBodyField,
		isOfficialNotice: t.Boolean({
			default: false,
			description:
				"Highlights official comments posted by Municipal Officers or Social Workers",
		}),
		helpfulCount: t.Integer({
			minimum: 0,
			default: 0,
			description: "Cached helpful-vote count displayed on the comment",
			examples: [18],
		}),
		deletedAt: t.Nullable(
			t.Date({
				description: "Soft-delete timestamp when removed for moderation or by author",
			}),
		),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Public neighborhood observation or official municipal comment on an issue" },
);

export const issueCommentReplyItemSchema = t.Object(
	{
		...issueCommentSchema.properties,
		author: authorSchema,
		isHelpfulVoted: t.Optional(
			t.Boolean({
				description:
					"Whether the current authenticated user has marked this reply as helpful",
			}),
		),
	},
	{ description: "Threaded reply comment enriched with author info and viewer vote state" },
);

export const issueCommentItemSchema = t.Object(
	{
		...issueCommentSchema.properties,
		author: authorSchema,
		isHelpfulVoted: t.Optional(
			t.Boolean({
				description:
					"Whether the current authenticated user has marked this comment as helpful",
			}),
		),
		replies: t.Optional(
			t.Array(issueCommentReplyItemSchema, {
				description: "Direct replies to this top-level comment in chronological order",
			}),
		),
	},
	{ description: "Top-level issue comment enriched with author, vote state, and replies" },
);

export const createIssueCommentBodySchema = t.Object(
	{
		body: commentBodyField,
		parentCommentId: t.Optional(
			t.Nullable(uuid("Optional parent comment ID when posting a reply")),
		),
		isOfficialNotice: t.Optional(
			t.Boolean({
				default: false,
				description:
					"Marks the comment as an official notice (permitted for officers/social workers/admins)",
			}),
		),
	},
	{ description: "Request body for posting a new comment or reply on a civic issue" },
);

export const updateIssueCommentBodySchema = t.Object(
	{
		body: commentBodyField,
	},
	{ description: "Request body for editing an existing comment" },
);

export const issueCommentQuerySchema = t.Object(
	{
		includeReplies: t.Optional(
			t.Boolean({
				default: true,
				description: "Include nested replies under each top-level comment",
			}),
		),
		officialOnly: t.Optional(
			t.Boolean({
				default: false,
				description: "Return only official municipal or social worker notices",
			}),
		),
		...paginationRequestProperties,
	},
	{ description: "Query parameters for listing comments on a civic issue" },
);

export const issueCommentListResponseSchema = t.Object(
	{
		data: t.Array(issueCommentItemSchema),
		...paginationProperties,
	},
	{ description: "Paginated list of comments for a civic issue" },
);

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export const notificationRecordSchema = t.Object(
	{
		id: uuid("Unique identifier of the notification"),
		recipientId: t.String({ description: "User identifier of the notification recipient" }),
		actorId: t.Nullable(
			t.String({
				description: "Optional user identifier who triggered the notification event",
			}),
		),
		issueId: t.Nullable(uuid("Optional related civic issue identifier")),
		issueUpdateId: t.Nullable(uuid("Optional related issue update identifier")),
		notificationType: notificationTypeSchema,
		title: t.String({
			minLength: 1,
			maxLength: 160,
			description: "Short notification heading",
			examples: ["Issue #TS-1084 moved to In Progress"],
		}),
		body: t.Nullable(
			t.String({
				description: "Detailed notification message or municipal feedback",
				examples: ["Resubmit clearer daylight photo showing the repaired valve."],
			}),
		),
		readAt: t.Nullable(
			t.Date({
				description: "Timestamp when the notification was read (null while unread)",
			}),
		),
		createdAt: t.Date(),
	},
	{
		description:
			"In-app notification record for citizens, co-reporters, and municipal officers",
	},
);

export const notificationItemSchema = t.Object(
	{
		...notificationRecordSchema.properties,
		actor: t.Nullable(authorSchema),
		issueTicketCode: t.Optional(
			t.Nullable(
				t.String({
					maxLength: 20,
					description: "Related issue ticket code for quick navigation",
					examples: ["TS-1084"],
				}),
			),
		),
	},
	{ description: "Notification item enriched with actor profile and related ticket code" },
);

export const notificationQuerySchema = t.Object(
	{
		unreadOnly: t.Optional(
			t.Boolean({
				default: false,
				description: "When true, return only unread notifications (readAt IS NULL)",
			}),
		),
		notificationType: t.Optional(notificationTypeSchema),
		...paginationRequestProperties,
	},
	{ description: "Query parameters for listing user notifications" },
);

export const markNotificationsReadBodySchema = t.Object(
	{
		notificationIds: t.Optional(
			t.Array(uuid("Notification ID to mark as read"), {
				description:
					"Specific notification IDs to mark read (ignored when markAll is true)",
			}),
		),
		markAll: t.Optional(
			t.Boolean({
				default: false,
				description:
					"When true, mark all unread notifications for the authenticated user as read",
			}),
		),
	},
	{ description: "Request body for marking one, several, or all notifications as read" },
);

export const markNotificationsReadResponseSchema = t.Object(
	{
		updatedCount: t.Integer({
			minimum: 0,
			description: "Number of notifications newly marked as read",
			examples: [3],
		}),
		unreadCount: t.Integer({
			minimum: 0,
			description: "Remaining unread notification count for the user",
			examples: [0],
		}),
	},
	{ description: "Response returned after marking notifications as read" },
);

export const notificationListResponseSchema = t.Object(
	{
		data: t.Array(notificationItemSchema),
		unreadCount: t.Integer({
			minimum: 0,
			description: "Total unread notifications for the authenticated user",
			examples: [4],
		}),
		...paginationProperties,
	},
	{ description: "Paginated in-app notification inbox response" },
);

export type IssueLike = Static<typeof issueLikeSchema>;
export type ToggleIssueLikeResponse = Static<typeof toggleIssueLikeResponseSchema>;

export type CommentHelpfulVote = Static<typeof commentHelpfulVoteSchema>;
export type ToggleCommentHelpfulResponse = Static<typeof toggleCommentHelpfulResponseSchema>;
export type IssueComment = Static<typeof issueCommentSchema>;
export type IssueCommentReplyItem = Static<typeof issueCommentReplyItemSchema>;
export type IssueCommentItem = Static<typeof issueCommentItemSchema>;
export type CreateIssueCommentBody = Static<typeof createIssueCommentBodySchema>;
export type UpdateIssueCommentBody = Static<typeof updateIssueCommentBodySchema>;
export type IssueCommentQuery = Static<typeof issueCommentQuerySchema>;
export type IssueCommentListResponse = Static<typeof issueCommentListResponseSchema>;

export type NotificationRecord = Static<typeof notificationRecordSchema>;
export type NotificationItem = Static<typeof notificationItemSchema>;
export type NotificationQuery = Static<typeof notificationQuerySchema>;
export type MarkNotificationsReadBody = Static<typeof markNotificationsReadBodySchema>;
export type MarkNotificationsReadResponse = Static<typeof markNotificationsReadResponseSchema>;
export type NotificationListResponse = Static<typeof notificationListResponseSchema>;
