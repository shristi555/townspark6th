import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { db } from "@orm/client";
import type { AdminUpdateApproval, AdminUpdateApprovalSearchResult } from "@schemas/admin_models";
import type { IssueProgressDetails } from "@schemas/issue_progress_models";
import { user } from "@tables/auth";
import { issueCategories } from "@tables/categories";
import { issues, issueUpdates } from "@tables/issues";
import { eq, inArray } from "drizzle-orm";

import { AuthUser, OptionalUser } from "@/auth/user_class";
import { AdminService } from "@/features/admin/service";
import { IssueProgressService } from "@/features/issues/progress_service";
import { app } from "@/index";

function extractCookieHeader(response: Response): string {
	const setCookies = response.headers.getSetCookie?.() ?? [];
	const pairs: string[] = [];
	for (const raw of setCookies) {
		const pair = raw.split(";")[0]?.trim();
		if (pair) pairs.push(pair);
	}
	return pairs.join("; ");
}

async function signupForCookie(
	email: string,
	name: string,
	role: "user" | "admin",
): Promise<{ userId: string; cookieHeader: string }> {
	const formData = new FormData();
	formData.append("name", name);
	formData.append("email", email);
	formData.append("password", "AdminTestPass123!");

	const res = await app.handle(
		new Request("http://localhost/auth/signup", {
			method: "POST",
			body: formData,
		}),
	);
	if (res.status !== 200) {
		const text = await res.text();
		throw new Error(`Failed to signup HTTP test user (${email}): ${res.status} ${text}`);
	}

	const cookieHeader = extractCookieHeader(res);
	const data = (await res.json()) as { user: { id: string } };
	const userId = data.user.id;

	if (role === "admin") {
		await db.update(user).set({ role: "admin" }).where(eq(user.id, userId));
	}

	return { userId, cookieHeader };
}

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
	let httpUserId = "";
	let httpUserCookie = "";
	let httpAdminId = "";
	let httpAdminCookie = "";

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

		const httpUser = await signupForCookie(
			`admin-http-user-${suffix}@example.com`,
			`Admin HTTP User ${suffix}`,
			"user",
		);
		httpUserId = httpUser.userId;
		httpUserCookie = httpUser.cookieHeader;

		const httpAdmin = await signupForCookie(
			`admin-http-admin-${suffix}@example.com`,
			`Admin HTTP Admin ${suffix}`,
			"admin",
		);
		httpAdminId = httpAdmin.userId;
		httpAdminCookie = httpAdmin.cookieHeader;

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
		await db
			.delete(user)
			.where(
				inArray(
					user.id,
					[reporterId, contributorId, adminId, httpUserId, httpAdminId].filter(Boolean),
				),
			);
	});

	test("blocks unauthenticated HTTP requests to /admin/stats, /admin/update-approvals, and /admin/update-approvals/:id", async () => {
		const statsRes = await app.handle(new Request("http://localhost/admin/stats"));
		expect(statsRes.status).toBe(401);

		const approvalsRes = await app.handle(
			new Request("http://localhost/admin/update-approvals"),
		);
		expect(approvalsRes.status).toBe(401);

		const detailRes = await app.handle(
			new Request(`http://localhost/admin/update-approvals/${pendingUpdateId}`),
		);
		expect(detailRes.status).toBe(401);
	});

	test("blocks non-admin HTTP requests to /admin/update-approvals/:id with 401", async () => {
		const detailRes = await app.handle(
			new Request(`http://localhost/admin/update-approvals/${pendingUpdateId}`, {
				headers: { Cookie: httpUserCookie },
			}),
		);
		expect(detailRes.status).toBe(401);
	});

	test("blocks non-admin and guest users at the service layer", async () => {
		await expect(AdminService.getStats(guest)).rejects.toMatchObject({ status: 401 });
		await expect(AdminService.getStats(contributor)).rejects.toMatchObject({ status: 401 });
		await expect(
			AdminService.getUpdateApprovals({ page: 1, limit: 20 }, contributor),
		).rejects.toMatchObject({ status: 401 });
		await expect(
			AdminService.getUpdateApprovalById(pendingUpdateId, guest),
		).rejects.toMatchObject({ status: 401 });
		await expect(
			AdminService.getUpdateApprovalById(pendingUpdateId, contributor),
		).rejects.toMatchObject({ status: 401 });
	});

	test("returns 404 for non-existent update approval ID in service and HTTP route", async () => {
		const nonExistentId = Bun.randomUUIDv7();

		await expect(
			AdminService.getUpdateApprovalById(nonExistentId, admin),
		).rejects.toMatchObject({ status: 404 });

		const res = await app.handle(
			new Request(`http://localhost/admin/update-approvals/${nonExistentId}`, {
				headers: { Cookie: httpAdminCookie },
			}),
		);
		expect(res.status).toBe(404);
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

	test("returns full AdminUpdateApproval details with normalized extras by ID in service and HTTP route", async () => {
		const item = await AdminService.getUpdateApprovalById(pendingUpdateId, admin);

		expect(item.id).toBe(pendingUpdateId);
		expect(item.title).toBe(`Community fix report ${suffix}`);
		expect(item.description).toBe("Crew arrived and repaired the broken section");
		expect(item.newStatus).toBe("resolved");
		expect(item.review).toBe("pending");
		expect(item.author.id).toBe(contributorId);
		expect(item.issue.id).toBe(pendingIssueId);
		expect(item.issue.category.id).toBe(categoryId);
		expect(item.issue.reporter.id).toBe(reporterId);
		expect(typeof item.issue.likesCount).toBe("number");
		expect(typeof item.issue.commentsCount).toBe("number");
		expect(typeof item.issue.isLiked).toBe("boolean");

		const res = await app.handle(
			new Request(`http://localhost/admin/update-approvals/${pendingUpdateId}`, {
				headers: { Cookie: httpAdminCookie },
			}),
		);
		expect(res.status).toBe(200);
		const httpBody = (await res.json()) as AdminUpdateApproval;
		expect(httpBody.id).toBe(pendingUpdateId);
		expect(httpBody.title).toBe(`Community fix report ${suffix}`);
		expect(httpBody.description).toBe("Crew arrived and repaired the broken section");
		expect(httpBody.newStatus).toBe("resolved");
		expect(httpBody.review).toBe("pending");
		expect(httpBody.author.id).toBe(contributorId);
		expect(httpBody.issue.id).toBe(pendingIssueId);
		expect(httpBody.issue.category.id).toBe(categoryId);
		expect(httpBody.issue.reporter.id).toBe(reporterId);
		expect(typeof httpBody.issue.likesCount).toBe("number");
		expect(typeof httpBody.issue.commentsCount).toBe("number");
		expect(typeof httpBody.issue.isLiked).toBe("boolean");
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

	test("rejecting via HTTP PATCH /issues/progress/approve/:progressId preserves parent issue status, lists under ?review=rejected, and blocks re-review with 400", async () => {
		const pendingToReject = await IssueProgressService.insert(
			{
				issueId: inProgressIssueId,
				title: `Reject candidate update ${suffix}`,
				description: "Claiming issue is resolved without sufficient proof",
				newStatus: "resolved",
			},
			contributor,
		);
		const rejectReason = "Insufficient photographic proof";

		// Non-admin cannot reject via HTTP
		const nonAdminRejectRes = await app.handle(
			new Request(`http://localhost/issues/progress/approve/${pendingToReject.id}`, {
				method: "PATCH",
				headers: {
					Cookie: httpUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ isApproved: false, reason: rejectReason }),
			}),
		);
		expect(nonAdminRejectRes.status).toBe(401);

		// Admin rejects via HTTP
		const rejectRes = await app.handle(
			new Request(`http://localhost/issues/progress/approve/${pendingToReject.id}`, {
				method: "PATCH",
				headers: {
					Cookie: httpAdminCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ isApproved: false, reason: rejectReason }),
			}),
		);
		expect(rejectRes.status).toBe(200);
		const rejectBody = (await rejectRes.json()) as IssueProgressDetails;
		expect(rejectBody.id).toBe(pendingToReject.id);
		expect(rejectBody.review).toBe("rejected");
		expect(rejectBody.reviewReason).toBe(rejectReason);

		// GET /admin/update-approvals/:id reflects rejected review + reason and keeps parent issue.status unchanged
		const detailRes = await app.handle(
			new Request(`http://localhost/admin/update-approvals/${pendingToReject.id}`, {
				headers: { Cookie: httpAdminCookie },
			}),
		);
		expect(detailRes.status).toBe(200);
		const detailBody = (await detailRes.json()) as AdminUpdateApproval;
		expect(detailBody.id).toBe(pendingToReject.id);
		expect(detailBody.review).toBe("rejected");
		expect(detailBody.reviewReason).toBe(rejectReason);
		expect(detailBody.issue.id).toBe(inProgressIssueId);
		expect(detailBody.issue.status).toBe("in_progress");

		// GET /admin/update-approvals?review=rejected includes the rejected item
		const rejectedListRes = await app.handle(
			new Request("http://localhost/admin/update-approvals?review=rejected&limit=50", {
				headers: { Cookie: httpAdminCookie },
			}),
		);
		expect(rejectedListRes.status).toBe(200);
		const rejectedListBody = (await rejectedListRes.json()) as AdminUpdateApprovalSearchResult;
		const listedRejected = rejectedListBody.data.find((item) => item.id === pendingToReject.id);
		expect(listedRejected).toBeDefined();
		expect(listedRejected?.review).toBe("rejected");
		expect(listedRejected?.reviewReason).toBe(rejectReason);
		expect(listedRejected?.issue.status).toBe("in_progress");

		// Re-reviewing an already-reviewed item returns 400
		const reReviewRejectedRes = await app.handle(
			new Request(`http://localhost/issues/progress/approve/${pendingToReject.id}`, {
				method: "PATCH",
				headers: {
					Cookie: httpAdminCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ isApproved: true, reason: "Re-review attempt" }),
			}),
		);
		expect(reReviewRejectedRes.status).toBe(400);

		const reReviewApprovedRes = await app.handle(
			new Request(`http://localhost/issues/progress/approve/${pendingUpdateId}`, {
				method: "PATCH",
				headers: {
					Cookie: httpAdminCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ isApproved: false, reason: "Re-review attempt" }),
			}),
		);
		expect(reReviewApprovedRes.status).toBe(400);
	});

	test("normalizes fractional, overflowing, and out-of-bounds pagination query params on GET /admin/update-approvals", async () => {
		const cases: ReadonlyArray<{
			query: string;
			expectedPage?: number;
			expectedLimit?: number;
			expectEmptyWithPrev?: boolean;
		}> = [
			{ query: "limit=2.5", expectedLimit: 2 },
			{ query: "page=1.5", expectedPage: 1 },
			{ query: "page=1e30", expectedPage: 1_000_000_000, expectEmptyWithPrev: true },
			{
				query: "page=99999999999999999999",
				expectedPage: 1_000_000_000,
				expectEmptyWithPrev: true,
			},
			{ query: "limit=1000", expectedLimit: 100 },
		];

		for (const testCase of cases) {
			const res = await app.handle(
				new Request(`http://localhost/admin/update-approvals?${testCase.query}`, {
					headers: { Cookie: httpAdminCookie },
				}),
			);
			expect(res.status).toBe(200);
			const body = (await res.json()) as AdminUpdateApprovalSearchResult;

			if (testCase.expectedPage !== undefined) {
				expect(body.meta.page).toBe(testCase.expectedPage);
			}
			if (testCase.expectedLimit !== undefined) {
				expect(body.meta.limit).toBe(testCase.expectedLimit);
			}
			if (testCase.expectEmptyWithPrev) {
				expect(body.data).toEqual([]);
				expect(body.meta.hasPreviousPage).toBe(true);
			}
		}
	});
});
