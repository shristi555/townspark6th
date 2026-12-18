import { type DB, type DbTransaction, db } from "@database/db";
import {
	issueCoReporters,
	issues,
	notifications,
	officerJurisdictions,
	user,
	userProfiles,
} from "@database/tables";
import type {
	MarkNotificationsReadBody,
	MarkNotificationsReadResponse,
	NotificationItem,
	NotificationListResponse,
	NotificationQuery,
} from "@database/typebox_types/engagement_model";
import type { IssueStatus, NotificationType } from "@database/typebox_types/enums";
import { and, count, desc, eq, inArray, isNull, or } from "drizzle-orm";

import { buildPaginationMeta, mapAuthor, normalizePagination } from "@/features/shared/query_utils";

type DbExecutor = DB | DbTransaction;

type IssueNotificationContext = {
	id: string;
	ticketCode: string;
	title: string;
	reporterId: string;
	municipalityId: string;
	wardId: string | null;
	categoryId: string;
};

const STATUS_LABELS: Record<IssueStatus, string> = {
	draft: "Draft",
	pending: "Pending",
	acknowledged: "Acknowledged",
	in_progress: "In Progress",
	resolved: "Resolved",
	rejected: "Rejected",
};

async function getSubscribedRecipientIds(
	tx: DbExecutor,
	issueId: string,
	reporterId: string,
	excludeActorId?: string,
): Promise<string[]> {
	const coReporters = await tx
		.select({ userId: issueCoReporters.userId })
		.from(issueCoReporters)
		.where(
			and(
				eq(issueCoReporters.issueId, issueId),
				eq(issueCoReporters.notificationsEnabled, true),
			),
		);

	const recipientSet = new Set<string>([reporterId]);
	for (const cr of coReporters) {
		recipientSet.add(cr.userId);
	}
	if (excludeActorId) {
		recipientSet.delete(excludeActorId);
	}
	return Array.from(recipientSet);
}

async function insertBatchNotifications(
	tx: DbExecutor,
	recipientIds: string[],
	payload: {
		actorId: string | null;
		issueId: string | null;
		issueUpdateId: string | null;
		notificationType: NotificationType;
		title: string;
		body: string | null;
	},
): Promise<void> {
	if (recipientIds.length === 0) return;

	const truncatedTitle = payload.title.slice(0, 160);
	await tx.insert(notifications).values(
		recipientIds.map((recipientId) => ({
			recipientId,
			actorId: payload.actorId,
			issueId: payload.issueId,
			issueUpdateId: payload.issueUpdateId,
			notificationType: payload.notificationType,
			title: truncatedTitle,
			body: payload.body,
		})),
	);
}

export const NotificationsService = {
	async listForUser(userId: string, query: NotificationQuery): Promise<NotificationListResponse> {
		const { page, limit, offset } = normalizePagination(query.page, query.limit);
		const conditions = [eq(notifications.recipientId, userId)];

		if (query.unreadOnly) {
			conditions.push(isNull(notifications.readAt));
		}
		if (query.notificationType) {
			conditions.push(eq(notifications.notificationType, query.notificationType));
		}

		const whereClause = and(...conditions);

		const [rows, totalRows, unreadRows] = await Promise.all([
			db
				.select()
				.from(notifications)
				.where(whereClause)
				.orderBy(desc(notifications.createdAt))
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(notifications).where(whereClause),
			db
				.select({ total: count() })
				.from(notifications)
				.where(and(eq(notifications.recipientId, userId), isNull(notifications.readAt))),
		]);

		const actorIds = Array.from(
			new Set(rows.map((r) => r.actorId).filter((id): id is string => Boolean(id))),
		);
		const issueIds = Array.from(
			new Set(rows.map((r) => r.issueId).filter((id): id is string => Boolean(id))),
		);

		const [actorRows, actorProfileRows, issueRows] = await Promise.all([
			actorIds.length > 0
				? db.select().from(user).where(inArray(user.id, actorIds))
				: Promise.resolve([]),
			actorIds.length > 0
				? db.select().from(userProfiles).where(inArray(userProfiles.userId, actorIds))
				: Promise.resolve([]),
			issueIds.length > 0
				? db
						.select({ id: issues.id, ticketCode: issues.ticketCode })
						.from(issues)
						.where(inArray(issues.id, issueIds))
				: Promise.resolve([]),
		]);

		const profileMap = new Map(actorProfileRows.map((p) => [p.userId, p]));
		const actorMap = new Map(
			actorRows.map((u) => [u.id, mapAuthor(u, profileMap.get(u.id))]),
		);
		const ticketMap = new Map(issueRows.map((i) => [i.id, i.ticketCode]));

		const data: NotificationItem[] = rows.map((row) => ({
			id: row.id,
			recipientId: row.recipientId,
			actorId: row.actorId ?? null,
			issueId: row.issueId ?? null,
			issueUpdateId: row.issueUpdateId ?? null,
			notificationType: row.notificationType,
			title: row.title,
			body: row.body ?? null,
			readAt: row.readAt ?? null,
			createdAt: row.createdAt,
			actor: row.actorId ? (actorMap.get(row.actorId) ?? null) : null,
			issueTicketCode: row.issueId ? (ticketMap.get(row.issueId) ?? null) : null,
		}));

		return {
			data,
			unreadCount: unreadRows[0]?.total ?? 0,
			meta: buildPaginationMeta(totalRows[0]?.total ?? 0, page, limit),
		};
	},

	async markRead(
		userId: string,
		body: MarkNotificationsReadBody,
	): Promise<MarkNotificationsReadResponse> {
		const now = new Date();
		let updatedCount = 0;

		if (body.markAll) {
			const updated = await db
				.update(notifications)
				.set({ readAt: now })
				.where(and(eq(notifications.recipientId, userId), isNull(notifications.readAt)))
				.returning({ id: notifications.id });
			updatedCount = updated.length;
		} else if (body.notificationIds && body.notificationIds.length > 0) {
			const updated = await db
				.update(notifications)
				.set({ readAt: now })
				.where(
					and(
						eq(notifications.recipientId, userId),
						inArray(notifications.id, body.notificationIds),
						isNull(notifications.readAt),
					),
				)
				.returning({ id: notifications.id });
			updatedCount = updated.length;
		}

		const [unreadRow] = await db
			.select({ total: count() })
			.from(notifications)
			.where(and(eq(notifications.recipientId, userId), isNull(notifications.readAt)));

		return {
			updatedCount,
			unreadCount: unreadRow?.total ?? 0,
		};
	},

	async notifyIssueStatusChanged(
		tx: DbExecutor,
		params: {
			issue: IssueNotificationContext;
			issueUpdateId: string;
			actorId: string;
			newStatus: IssueStatus;
			detailBody?: string | null;
		},
	): Promise<void> {
		const recipients = await getSubscribedRecipientIds(
			tx,
			params.issue.id,
			params.issue.reporterId,
			params.actorId,
		);
		const notificationType: NotificationType =
			params.newStatus === "acknowledged" ? "issue_acknowledged" : "issue_status_changed";
		const statusLabel = STATUS_LABELS[params.newStatus];
		const title =
			params.newStatus === "acknowledged"
				? `Issue #${params.issue.ticketCode} has been acknowledged`
				: `Issue #${params.issue.ticketCode} moved to ${statusLabel}`;

		await insertBatchNotifications(tx, recipients, {
			actorId: params.actorId,
			issueId: params.issue.id,
			issueUpdateId: params.issueUpdateId,
			notificationType,
			title,
			body: params.detailBody ?? params.issue.title,
		});
	},

	async notifyCoReporterJoined(
		tx: DbExecutor,
		params: {
			issue: IssueNotificationContext;
			actorId: string;
			actorName?: string;
		},
	): Promise<void> {
		if (params.issue.reporterId === params.actorId) return;
		await insertBatchNotifications(tx, [params.issue.reporterId], {
			actorId: params.actorId,
			issueId: params.issue.id,
			issueUpdateId: null,
			notificationType: "co_reporter_joined",
			title: `A neighbor confirmed issue #${params.issue.ticketCode}`,
			body: params.actorName
				? `${params.actorName} confirmed your report within 500m.`
				: "A nearby citizen confirmed your report within 500m.",
		});
	},

	async notifyUpdateRequestSubmitted(
		tx: DbExecutor,
		params: {
			issue: IssueNotificationContext;
			issueUpdateId: string;
			actorId: string;
			note?: string | null;
		},
	): Promise<void> {
		const wardMatch = params.issue.wardId
			? or(isNull(officerJurisdictions.wardId), eq(officerJurisdictions.wardId, params.issue.wardId))
			: isNull(officerJurisdictions.wardId);

		const categoryMatch = or(
			isNull(officerJurisdictions.categoryId),
			eq(officerJurisdictions.categoryId, params.issue.categoryId),
		);

		const officers = await tx
			.select({ userId: officerJurisdictions.userId })
			.from(officerJurisdictions)
			.innerJoin(user, eq(officerJurisdictions.userId, user.id))
			.where(
				and(
					eq(officerJurisdictions.isActive, true),
					eq(officerJurisdictions.municipalityId, params.issue.municipalityId),
					wardMatch,
					categoryMatch,
					inArray(user.role, ["municipal_officer", "admin"]),
				),
			);

		const recipientSet = new Set<string>([params.issue.reporterId]);
		for (const officer of officers) {
			recipientSet.add(officer.userId);
		}
		recipientSet.delete(params.actorId);

		await insertBatchNotifications(tx, Array.from(recipientSet), {
			actorId: params.actorId,
			issueId: params.issue.id,
			issueUpdateId: params.issueUpdateId,
			notificationType: "update_request_submitted",
			title: `New verification update request on #${params.issue.ticketCode}`,
			body: params.note ?? params.issue.title,
		});
	},

	async notifyUpdateRequestReviewed(
		tx: DbExecutor,
		params: {
			issue: IssueNotificationContext;
			issueUpdateId: string;
			authorId: string;
			reviewerId: string;
			decision: "approved" | "rejected";
			municipalNote?: string | null;
		},
	): Promise<void> {
		if (params.authorId === params.reviewerId) return;
		const notificationType: NotificationType =
			params.decision === "approved"
				? "update_request_approved"
				: "update_request_rejected";
		const title =
			params.decision === "approved"
				? `Your update request on #${params.issue.ticketCode} was approved`
				: `Your update request on #${params.issue.ticketCode} was rejected`;

		await insertBatchNotifications(tx, [params.authorId], {
			actorId: params.reviewerId,
			issueId: params.issue.id,
			issueUpdateId: params.issueUpdateId,
			notificationType,
			title,
			body: params.municipalNote ?? null,
		});
	},

	async notifyOfficialCommentPosted(
		tx: DbExecutor,
		params: {
			issue: IssueNotificationContext;
			actorId: string;
			commentBody: string;
		},
	): Promise<void> {
		const recipients = await getSubscribedRecipientIds(
			tx,
			params.issue.id,
			params.issue.reporterId,
			params.actorId,
		);

		await insertBatchNotifications(tx, recipients, {
			actorId: params.actorId,
			issueId: params.issue.id,
			issueUpdateId: null,
			notificationType: "official_comment_posted",
			title: `Official municipal notice on #${params.issue.ticketCode}`,
			body: params.commentBody.slice(0, 500),
		});
	},
};
