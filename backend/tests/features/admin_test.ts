import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { db } from "@orm/client";
import { user } from "@tables/auth";
import { issueCategories } from "@tables/categories";
import { issues, issueUpdates } from "@tables/issues";
import { eq, inArray } from "drizzle-orm";

import { AuthUser, OptionalUser } from "@/auth/user_class";
import { AdminService } from "@/features/admin/service";
import { IssueProgressService } from "@/features/issues/progress_service";
import { app } from "@/index";

function makeAuthUser(id: string, role: "user" | "admin", suffix: string): AuthUser {
	const now = new Date();
	return new AuthUser({
		user: {
			id,
			name: `Admin Test ${role} ${suffix}`,
			email: `admin-test-${role}-${suffix}@example.com`,
			emailVerified: true,
			image: null,
			createdAt: now,
			updatedAt: now,
			role,
			banned: false,
			banReason: null,
			banExpires: null,
		},
		session: {
			id: `session-${id}`,
			token: `token-${id}`,
			userId: id,
			expiresAt: new Date(now.getTime() + 60_000),
			createdAt: now,
			updatedAt: now,
			ipAddress: null,
			userAgent: null,
			impersonatedBy: null,
		},
	});
}

describe("AdminService & /admin routes", () => {
	const suffix = Bun.randomUUIDv7();
	const reporterId = `adm-reporter-${suffix}`;
	const contributorId = `adm-contributor-${suffix}`;
	const adminId = `adm-admin-${suffix}`;
	const categoryId = Bun.randomUUIDv7();

	const pendingIssueId = Bun.randomUUIDv7();
	const inProgressIssueId = Bun.randomUUIDv7();
	const resolvedIssueId = Bun.randomUUIDv7();
	const allIssueIds = [pendingIssueId, inProgressIssueId, resolvedIssueId];

	const reporter = makeAuthUser(reporterId, "user", `rep-${suffix}`);
	const contributor = makeAuthUser(contributorId, "user", `con-${suffix}`);
	const admin = makeAuthUser(adminId, "admin", `adm-${suffix}`);
	const guest = new OptionalUser(null);

	let baselineStats: {
		totalIssues: number;
		pendingIssues: number;
		inProgressIssues: number;
		resolvedIssues: number;
		pendingUpdateApprovals: number;
	};
	let pendingUpdateId = "";

	beforeAll(async () => {
		const now = new Date();
		await db.insert(user).values([
			{
				id: reporterId,
				name: reporter.name,
				email: reporter.email,
				emailVerified: true,
				createdAt: now,
				updatedAt: now,
				role: "user",
			},
			{
				id: contributorId,
				name: contributor.name,
				email: contributor.email,
				emailVerified: true,
				createdAt: now,
				updatedAt: now,
				role: "user",
			},
			{
				id: adminId,
				name: admin.name,
				email: admin.email,
				emailVerified: true,
				createdAt: now,
				updatedAt: now,
				role: "admin",
			},
		]);

		baselineStats = await AdminService.getStats(admin);

		await db.insert(issueCategories).values({
			id: categoryId,
			name: `Admin Test Cat ${suffix}`,
			createdAt: now,
			updatedAt: now,
		});

		await db.insert(issues).values([
			{
				id: pendingIssueId,
				reporterId,
				categoryId,
				name: `Pending issue ${suffix}`,
				description: "P".repeat(120),
				images: [],
				location: [26.6636, 87.2747],
				status: "pending",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: inProgressIssueId,
				reporterId,
				categoryId,
				name: `In-progress issue ${suffix}`,
				description: "I".repeat(120),
				images: [],
				location: [26.6636, 87.2747],
				status: "in_progress",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: resolvedIssueId,
				reporterId,
				categoryId,
				name: `Resolved issue ${suffix}`,
				description: "R".repeat(120),
				images: [],
				location: [26.6636, 87.2747],
				status: "resolved",
				createdAt: now,
				updatedAt: now,
			},
		]);

		// Contributor update on another user's issue starts as pending review
		const created = await IssueProgressService.insert(
			{
				issueId: pendingIssueId,
				title: `Community fix report ${suffix}`,
				description: "Crew arrived and repaired the broken section",
				newStatus: "resolved",
			},
			contributor,
		);
		pendingUpdateId = created.id;
	});

	afterAll(async () => {
		await db.delete(issueUpdates).where(inArray(issueUpdates.issueId, allIssueIds));
		await db.delete(issues).where(inArray(issues.id, allIssueIds));
		await db.delete(issueCategories).where(eq(issueCategories.id, categoryId));
		await db.delete(user).where(inArray(user.id, [reporterId, contributorId, adminId]));
	});

	test("blocks unauthenticated HTTP requests to /admin/stats and /admin/update-approvals", async () => {
		const statsRes = await app.handle(new Request("http://localhost/admin/stats"));
		expect(statsRes.status).toBe(401);

		const approvalsRes = await app.handle(
			new Request("http://localhost/admin/update-approvals"),
		);
		expect(approvalsRes.status).toBe(401);
	});

	test("blocks non-admin and guest users at the service layer", async () => {
		await expect(AdminService.getStats(guest)).rejects.toMatchObject({ status: 401 });
		await expect(AdminService.getStats(contributor)).rejects.toMatchObject({ status: 401 });
		await expect(
			AdminService.getUpdateApprovals({ page: 1, limit: 20 }, contributor),
		).rejects.toMatchObject({ status: 401 });
	});

	test("returns accurate overall issue and pending approval stats for admin", async () => {
		const stats = await AdminService.getStats(admin);

		expect(stats.totalIssues).toBe(baselineStats.totalIssues + 3);
		expect(stats.pendingIssues).toBe(baselineStats.pendingIssues + 1);
		expect(stats.inProgressIssues).toBe(baselineStats.inProgressIssues + 1);
		expect(stats.resolvedIssues).toBe(baselineStats.resolvedIssues + 1);
		expect(stats.pendingUpdateApprovals).toBe(baselineStats.pendingUpdateApprovals + 1);
	});

	test("lists pending update approvals joined with issue and author", async () => {
		const result = await AdminService.getUpdateApprovals({ page: 1, limit: 50 }, admin);

		expect(result.meta.page).toBe(1);
		expect(result.meta.limit).toBe(50);
		expect(result.meta.totalItems).toBeGreaterThanOrEqual(1);

		const match = result.data.find((item) => item.id === pendingUpdateId);
		expect(match).toBeDefined();
		expect(match?.review).toBe("pending");
		expect(match?.newStatus).toBe("resolved");
		expect(match?.author.id).toBe(contributorId);
		expect(match?.issue.id).toBe(pendingIssueId);
		expect(match?.issue.category.id).toBe(categoryId);
		expect(match?.issue.reporter.id).toBe(reporterId);
		expect(typeof match?.issue.likesCount).toBe("number");
		expect(typeof match?.issue.commentsCount).toBe("number");
		expect(typeof match?.issue.isLiked).toBe("boolean");
	});

	test("approving via existing IssueProgressService updates stats and moves item out of pending queue", async () => {
		await IssueProgressService.approve(
			pendingUpdateId,
			{ isApproved: true, reason: "Verified photo proof" },
			admin,
		);

		const statsAfter = await AdminService.getStats(admin);
		expect(statsAfter.pendingIssues).toBe(baselineStats.pendingIssues);
		expect(statsAfter.resolvedIssues).toBe(baselineStats.resolvedIssues + 2);
		expect(statsAfter.pendingUpdateApprovals).toBe(baselineStats.pendingUpdateApprovals);

		const pendingList = await AdminService.getUpdateApprovals({ page: 1, limit: 50 }, admin);
		expect(pendingList.data.some((item) => item.id === pendingUpdateId)).toBe(false);

		const approvedList = await AdminService.getUpdateApprovals(
			{ page: 1, limit: 50, review: "approved" },
			admin,
		);
		const approvedItem = approvedList.data.find((item) => item.id === pendingUpdateId);
		expect(approvedItem).toBeDefined();
		expect(approvedItem?.review).toBe("approved");
		expect(approvedItem?.issue.status).toBe("resolved");
	});
});
