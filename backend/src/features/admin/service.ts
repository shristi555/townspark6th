import { db } from "@orm/client";
import type {
	AdminStats,
	AdminUpdateApproval,
	AdminUpdateApprovalQuery,
	AdminUpdateApprovalSearchResult,
} from "@schemas/admin_models";
import type { IssueStatus } from "@schemas/enums";
import type { Issue } from "@schemas/issue_models";
import type { PaginationMeta } from "@schemas/utility_types";
import { issues, issueUpdates } from "@tables/issues";
import { and, desc, eq } from "drizzle-orm";

import type { AppUser } from "@/auth/user_class";
import { BadRequestError, NotFoundError } from "@/error_handler";

import { getExtraFields as getIssueExtraFields } from "../issues/service";

class _AdminService {
	private normalizeUpdateApprovalRow(row: AdminUpdateApproval): AdminUpdateApproval {
		// Normalize SQLite nested-relation extras (exists() -> 0/1, count() -> number)
		return {
			...row,
			issue: {
				...row.issue,
				likesCount: Number(row.issue.likesCount),
				commentsCount: Number(row.issue.commentsCount),
				isLiked: Boolean(row.issue.isLiked),
				isDeleted: Boolean(row.issue.isDeleted),
			},
		};
	}

	async getStats(user: AppUser): Promise<AdminStats> {
		user.ensureAdmin({
			operation: "get admin stats",
			user: user.errorContext,
		});

		const activeCondition = eq(issues.isDeleted, false);

		const [
			totalIssues,
			pendingIssues,
			inProgressIssues,
			resolvedIssues,
			deletedIssues,
			pendingUpdateApprovals,
		] = await Promise.all([
			db.$count(issues, activeCondition),
			db.$count(issues, and(activeCondition, eq(issues.status, "pending"))),
			db.$count(issues, and(activeCondition, eq(issues.status, "in_progress"))),
			db.$count(issues, and(activeCondition, eq(issues.status, "resolved"))),
			db.$count(issues, eq(issues.isDeleted, true)),
			db.$count(issueUpdates, eq(issueUpdates.review, "pending")),
		]);

		return {
			totalIssues,
			pendingIssues,
			inProgressIssues,
			resolvedIssues,
			deletedIssues,
			pendingUpdateApprovals,
		};
	}

	async getUpdateApprovals(
		query: AdminUpdateApprovalQuery,
		user: AppUser,
	): Promise<AdminUpdateApprovalSearchResult> {
		user.ensureAdmin({
			operation: "get admin update approvals",
			user: user.errorContext,
		});

		const rawPage =
			query.page !== undefined && Number.isFinite(query.page) ? Math.trunc(query.page) : 1;
		const page = Math.min(1_000_000_000, Math.max(1, rawPage));
		const rawLimit =
			query.limit !== undefined && Number.isFinite(query.limit)
				? Math.trunc(query.limit)
				: 20;
		const limit = Math.min(100, Math.max(1, rawLimit));
		const offset = (page - 1) * limit;
		const review = query.review ?? "pending";
		const whereCondition = eq(issueUpdates.review, review);

		const [rawRows, totalItems] = await Promise.all([
			db.query.issueUpdates.findMany({
				where: whereCondition,
				orderBy: [desc(issueUpdates.createdAt)],
				limit,
				offset,
				with: {
					author: true,
					issue: {
						extras: (fields) => getIssueExtraFields(user, fields.id),
						with: {
							category: true,
							reporter: true,
						},
					},
				},
			}),
			db.$count(issueUpdates, whereCondition),
		]);

		const data: AdminUpdateApproval[] = rawRows.map((row) =>
			this.normalizeUpdateApprovalRow(row),
		);

		const totalPages = Math.max(1, Math.ceil(totalItems / limit));
		const meta: PaginationMeta = {
			page,
			limit,
			totalItems,
			totalPages,
			hasPreviousPage: page > 1,
			hasNextPage: page < totalPages,
		};

		return {
			data,
			meta,
		};
	}

	async getUpdateApprovalById(id: string, user: AppUser): Promise<AdminUpdateApproval> {
		user.ensureAdmin({
			operation: "get admin update approval by id",
			user: user.errorContext,
		});

		const row = await db.query.issueUpdates.findFirst({
			where: eq(issueUpdates.id, id),
			with: {
				author: true,
				issue: {
					extras: (fields) => getIssueExtraFields(user, fields.id),
					with: {
						category: true,
						reporter: true,
					},
				},
			},
		});

		if (!row) {
			throw NotFoundError(`Update approval with id ${id} does not exist`, {
				user: user.errorContext,
				operation: "get admin update approval by id",
				cause: `Issue update ${id} not found`,
			});
		}

		return this.normalizeUpdateApprovalRow(row);
	}

	async updateIssueStatus(issueId: string, status: IssueStatus, user: AppUser): Promise<Issue> {
		user.ensureAdmin({
			operation: "admin update issue status",
			user: user.errorContext,
		});

		const existing = await db.query.issues.findFirst({
			where: eq(issues.id, issueId),
			columns: {
				id: true,
				isDeleted: true,
			},
		});

		if (!existing) {
			throw NotFoundError(`Issue with id ${issueId} does not exist`, {
				user: user.errorContext,
				operation: "admin update issue status",
				cause: `Issue ${issueId} not found`,
			});
		}

		if (existing.isDeleted) {
			throw BadRequestError("Cannot update status of a deleted issue", {
				user: user.errorContext,
				operation: "admin update issue status",
				cause: `Issue ${issueId} is soft-deleted`,
			});
		}

		await db
			.update(issues)
			.set({
				status,
				updatedAt: new Date(),
			})
			.where(eq(issues.id, issueId));

		const updated = await db.query.issues.findFirst({
			where: eq(issues.id, issueId),
			extras: (fields) => getIssueExtraFields(user, fields.id),
			with: {
				category: true,
				reporter: true,
			},
		});

		if (!updated) {
			throw NotFoundError(`Issue with id ${issueId} does not exist`, {
				user: user.errorContext,
				operation: "admin update issue status",
				cause: `Updated issue ${issueId} not found`,
			});
		}

		return {
			...updated,
			likesCount: Number(updated.likesCount),
			commentsCount: Number(updated.commentsCount),
			isLiked: Boolean(updated.isLiked),
			isDeleted: Boolean(updated.isDeleted),
		};
	}
}

export const AdminService = new _AdminService();
