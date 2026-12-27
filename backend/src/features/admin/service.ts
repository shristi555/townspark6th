import { db } from "@orm/client";
import type {
	AdminStats,
	AdminUpdateApproval,
	AdminUpdateApprovalQuery,
	AdminUpdateApprovalSearchResult,
} from "@schemas/admin_models";
import type { PaginationMeta } from "@schemas/utility_types";
import { issues, issueUpdates } from "@tables/issues";
import { desc, eq } from "drizzle-orm";

import type { AppUser } from "@/auth/user_class";

import { getExtraFields as getIssueExtraFields } from "../issues/service";

class _AdminService {
	async getStats(user: AppUser): Promise<AdminStats> {
		user.ensureAdmin({
			operation: "get admin stats",
			user: user.errorContext,
		});

		const [
			totalIssues,
			pendingIssues,
			inProgressIssues,
			resolvedIssues,
			pendingUpdateApprovals,
		] = await Promise.all([
			db.$count(issues),
			db.$count(issues, eq(issues.status, "pending")),
			db.$count(issues, eq(issues.status, "in_progress")),
			db.$count(issues, eq(issues.status, "resolved")),
			db.$count(issueUpdates, eq(issueUpdates.review, "pending")),
		]);

		return {
			totalIssues,
			pendingIssues,
			inProgressIssues,
			resolvedIssues,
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

		const page = Math.max(1, query.page ?? 1);
		const limit = Math.max(1, query.limit ?? 20);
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

		// Normalize SQLite nested-relation extras (exists() -> 0/1, count() -> number)
		const data: AdminUpdateApproval[] = rawRows.map((row) => ({
			...row,
			issue: {
				...row.issue,
				likesCount: Number(row.issue.likesCount),
				commentsCount: Number(row.issue.commentsCount),
				isLiked: Boolean(row.issue.isLiked),
			},
		}));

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
}

export const AdminService = new _AdminService();
