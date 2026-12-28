import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { db } from "@orm/client";
import type { AdminStats } from "@schemas/admin_models";
import type { Issue, IssueDetails, IssueSearchResult } from "@schemas/issue_models";
import type { DeleteResponse } from "@schemas/utility_types";
import { user } from "@tables/auth";
import { issueCategories } from "@tables/categories";
import { issues } from "@tables/issues";
import { eq, inArray } from "drizzle-orm";

import { ProfileService } from "@/features/profile/service";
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
	formData.append("password", "SoftDeleteTest123!");

	const res = await app.handle(
		new Request("http://localhost/auth/signup", {
			method: "POST",
			body: formData,
		}),
	);
	if (res.status !== 200) {
		const text = await res.text();
		throw new Error(`Failed to signup test user (${email}): ${res.status} ${text}`);
	}

	const cookieHeader = extractCookieHeader(res);
	const data = (await res.json()) as { user: { id: string } };
	const userId = data.user.id;

	if (role === "admin") {
		await db.update(user).set({ role: "admin" }).where(eq(user.id, userId));
	}

	return { userId, cookieHeader };
}

describe("Issue soft-delete, /issues/deleted, and PATCH /admin/issues/:id/status", () => {
	const suffix = Bun.randomUUIDv7();
	const categoryId = Bun.randomUUIDv7();

	const ownerIssue1Id = Bun.randomUUIDv7(); // soft-deleted by owner
	const ownerIssue2Id = Bun.randomUUIDv7(); // soft-deleted by admin
	const ownerActiveIssueId = Bun.randomUUIDv7(); // remains active, status changed by admin
	const adminIssueId = Bun.randomUUIDv7(); // owned by admin, soft-deleted by admin (for ?mine=true)
	const allIssueIds = [ownerIssue1Id, ownerIssue2Id, ownerActiveIssueId, adminIssueId];

	let ownerId = "";
	let ownerCookie = "";
	let otherUserId = "";
	let otherUserCookie = "";
	let adminId = "";
	let adminCookie = "";

	let baselineStats: AdminStats;

	beforeAll(async () => {
		const ownerSignup = await signupForCookie(
			`sd-owner-${suffix}@example.com`,
			`SD Owner ${suffix}`,
			"user",
		);
		ownerId = ownerSignup.userId;
		ownerCookie = ownerSignup.cookieHeader;

		const otherSignup = await signupForCookie(
			`sd-other-${suffix}@example.com`,
			`SD Other ${suffix}`,
			"user",
		);
		otherUserId = otherSignup.userId;
		otherUserCookie = otherSignup.cookieHeader;

		const adminSignup = await signupForCookie(
			`sd-admin-${suffix}@example.com`,
			`SD Admin ${suffix}`,
			"admin",
		);
		adminId = adminSignup.userId;
		adminCookie = adminSignup.cookieHeader;

		const statsRes = await app.handle(
			new Request("http://localhost/admin/stats", {
				headers: { Cookie: adminCookie },
			}),
		);
		expect(statsRes.status).toBe(200);
		baselineStats = (await statsRes.json()) as AdminStats;

		const now = new Date();
		await db.insert(issueCategories).values({
			id: categoryId,
			name: `SD Category ${suffix}`,
			createdAt: now,
			updatedAt: now,
		});

		await db.insert(issues).values([
			{
				id: ownerIssue1Id,
				reporterId: ownerId,
				categoryId,
				name: `Owner issue 1 ${suffix}`,
				description: "A".repeat(120),
				images: [],
				location: [26.6636, 87.2747],
				status: "pending",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: ownerIssue2Id,
				reporterId: ownerId,
				categoryId,
				name: `Owner issue 2 ${suffix}`,
				description: "B".repeat(120),
				images: [],
				location: [26.6636, 87.2747],
				status: "in_progress",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: ownerActiveIssueId,
				reporterId: ownerId,
				categoryId,
				name: `Owner active issue ${suffix}`,
				description: "C".repeat(120),
				images: [],
				location: [26.6636, 87.2747],
				status: "pending",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: adminIssueId,
				reporterId: adminId,
				categoryId,
				name: `Admin own issue ${suffix}`,
				description: "D".repeat(120),
				images: [],
				location: [26.6636, 87.2747],
				status: "resolved",
				createdAt: now,
				updatedAt: now,
			},
		]);
	});

	afterAll(async () => {
		await db.delete(issues).where(inArray(issues.id, allIssueIds));
		await db.delete(issueCategories).where(eq(issueCategories.id, categoryId));
		await db
			.delete(user)
			.where(inArray(user.id, [ownerId, otherUserId, adminId].filter(Boolean)));
	});

	test("rejects DELETE /issues/:id for guest (401), non-owner (403), missing/empty reason, and non-existent issue (404)", async () => {
		// Guest -> 401
		const guestRes = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ reason: "Guest attempting delete" }),
			}),
		);
		expect(guestRes.status).toBe(401);

		// Non-owner regular user -> 403
		const nonOwnerRes = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				method: "DELETE",
				headers: {
					Cookie: otherUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ reason: "Other user attempting delete" }),
			}),
		);
		expect(nonOwnerRes.status).toBe(403);

		// Missing reason -> 422
		const missingReasonRes = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				method: "DELETE",
				headers: {
					Cookie: ownerCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({}),
			}),
		);
		expect(missingReasonRes.status).toBe(422);

		// Empty / too-short reason -> 422
		const emptyReasonRes = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				method: "DELETE",
				headers: {
					Cookie: ownerCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ reason: "" }),
			}),
		);
		expect(emptyReasonRes.status).toBe(422);

		// Whitespace-only reason (passes minLength 3, fails trim check) -> 400
		const whitespaceReasonRes = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				method: "DELETE",
				headers: {
					Cookie: ownerCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ reason: "     " }),
			}),
		);
		expect(whitespaceReasonRes.status).toBe(400);

		// Non-existent issue -> 404
		const notFoundRes = await app.handle(
			new Request(`http://localhost/issues/${Bun.randomUUIDv7()}`, {
				method: "DELETE",
				headers: {
					Cookie: ownerCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ reason: "Deleting missing issue" }),
			}),
		);
		expect(notFoundRes.status).toBe(404);
	});

	test("soft-deletes issue by owner with trimmed reason and rejects re-deletion (400)", async () => {
		const res = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				method: "DELETE",
				headers: {
					Cookie: ownerCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ reason: "  Duplicate report by mistake  " }),
			}),
		);
		expect(res.status).toBe(200);
		const body = (await res.json()) as DeleteResponse;
		expect(body.success).toBe(true);

		const row = await db.query.issues.findFirst({ where: eq(issues.id, ownerIssue1Id) });
		expect(row).toBeDefined();
		expect(row?.isDeleted).toBe(true);
		expect(row?.deleteReason).toBe("Duplicate report by mistake");
		expect(row?.deletedBy).toBe(ownerId);
		expect(row?.deletedAt).toBeInstanceOf(Date);

		// Already-deleted -> 400
		const againRes = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				method: "DELETE",
				headers: {
					Cookie: ownerCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ reason: "Trying to delete again" }),
			}),
		);
		expect(againRes.status).toBe(400);
	});

	test("soft-deletes another user's issue and own issue as admin", async () => {
		const adminDeleteOtherRes = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue2Id}`, {
				method: "DELETE",
				headers: {
					Cookie: adminCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ reason: "Spam content removed by moderator" }),
			}),
		);
		expect(adminDeleteOtherRes.status).toBe(200);

		const row = await db.query.issues.findFirst({ where: eq(issues.id, ownerIssue2Id) });
		expect(row?.isDeleted).toBe(true);
		expect(row?.deleteReason).toBe("Spam content removed by moderator");
		expect(row?.deletedBy).toBe(adminId);

		const adminDeleteOwnRes = await app.handle(
			new Request(`http://localhost/issues/${adminIssueId}`, {
				method: "DELETE",
				headers: {
					Cookie: adminCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ reason: "Admin cleaning up test issue" }),
			}),
		);
		expect(adminDeleteOwnRes.status).toBe(200);
	});

	test("public GET /issues excludes deleted issues; GET /issues/:id enforces visibility", async () => {
		const feedRes = await app.handle(
			new Request(
				`http://localhost/issues?searchQuery=${encodeURIComponent(suffix)}&limit=50`,
			),
		);
		expect(feedRes.status).toBe(200);
		const feed = (await feedRes.json()) as IssueSearchResult;
		const feedIds = feed.data.map((item) => item.id);
		expect(feedIds).toContain(ownerActiveIssueId);
		expect(feedIds).not.toContain(ownerIssue1Id);
		expect(feedIds).not.toContain(ownerIssue2Id);
		expect(feedIds).not.toContain(adminIssueId);

		// Guest cannot view soft-deleted issue -> 404
		const guestDetail = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`),
		);
		expect(guestDetail.status).toBe(404);

		// Other regular user cannot view soft-deleted issue -> 404
		const otherDetail = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				headers: { Cookie: otherUserCookie },
			}),
		);
		expect(otherDetail.status).toBe(404);

		// Owner can view own soft-deleted issue -> 200
		const ownerDetailRes = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				headers: { Cookie: ownerCookie },
			}),
		);
		expect(ownerDetailRes.status).toBe(200);
		const ownerDetail = (await ownerDetailRes.json()) as IssueDetails;
		expect(ownerDetail.id).toBe(ownerIssue1Id);
		expect(ownerDetail.isDeleted).toBe(true);
		expect(ownerDetail.deleteReason).toBe("Duplicate report by mistake");
		expect(ownerDetail.deletedBy).toBe(ownerId);

		// Admin can view anyone's soft-deleted issue -> 200
		const adminDetailRes = await app.handle(
			new Request(`http://localhost/issues/${ownerIssue1Id}`, {
				headers: { Cookie: adminCookie },
			}),
		);
		expect(adminDetailRes.status).toBe(200);
		const adminDetail = (await adminDetailRes.json()) as IssueDetails;
		expect(adminDetail.id).toBe(ownerIssue1Id);
		expect(adminDetail.isDeleted).toBe(true);
	});

	test("ProfileService.getUserDetails excludes soft-deleted issues from counts and reportedIssues", async () => {
		const profile = await ProfileService.getUserDetails(ownerId);
		expect(profile.totalIssueReported).toBe(1);
		expect(profile.totalIssueInProgress).toBe(1);
		expect(profile.totalIssueSolved).toBe(0);
		expect(profile.reportedIssues.map((i) => i.id)).toEqual([ownerActiveIssueId]);
	});

	test("GET /issues/deleted returns 401 for guest, own deleted for user, all (or mine=true) for admin", async () => {
		// Guest -> 401
		const guestRes = await app.handle(new Request("http://localhost/issues/deleted"));
		expect(guestRes.status).toBe(401);

		// Owner -> only own deleted issues (ownerIssue1Id, ownerIssue2Id), NOT adminIssueId
		const ownerRes = await app.handle(
			new Request(
				`http://localhost/issues/deleted?searchQuery=${encodeURIComponent(suffix)}&limit=50`,
				{
					headers: { Cookie: ownerCookie },
				},
			),
		);
		expect(ownerRes.status).toBe(200);
		const ownerDeleted = (await ownerRes.json()) as IssueSearchResult;
		const ownerDeletedIds = ownerDeleted.data.map((i) => i.id);
		expect(ownerDeletedIds).toContain(ownerIssue1Id);
		expect(ownerDeletedIds).toContain(ownerIssue2Id);
		expect(ownerDeletedIds).not.toContain(adminIssueId);
		expect(ownerDeletedIds).not.toContain(ownerActiveIssueId);

		// Other user -> none of these deleted issues
		const otherRes = await app.handle(
			new Request(
				`http://localhost/issues/deleted?searchQuery=${encodeURIComponent(suffix)}&limit=50`,
				{
					headers: { Cookie: otherUserCookie },
				},
			),
		);
		expect(otherRes.status).toBe(200);
		const otherDeleted = (await otherRes.json()) as IssueSearchResult;
		expect(otherDeleted.data).toHaveLength(0);

		// Admin -> all deleted issues
		const adminAllRes = await app.handle(
			new Request(
				`http://localhost/issues/deleted?searchQuery=${encodeURIComponent(suffix)}&limit=50`,
				{
					headers: { Cookie: adminCookie },
				},
			),
		);
		expect(adminAllRes.status).toBe(200);
		const adminAllDeleted = (await adminAllRes.json()) as IssueSearchResult;
		const adminAllIds = adminAllDeleted.data.map((i) => i.id);
		expect(adminAllIds).toContain(ownerIssue1Id);
		expect(adminAllIds).toContain(ownerIssue2Id);
		expect(adminAllIds).toContain(adminIssueId);

		// Admin with mine=true -> only admin's own deleted issues
		const adminMineRes = await app.handle(
			new Request(
				`http://localhost/issues/deleted?searchQuery=${encodeURIComponent(suffix)}&mine=true&limit=50`,
				{
					headers: { Cookie: adminCookie },
				},
			),
		);
		expect(adminMineRes.status).toBe(200);
		const adminMineDeleted = (await adminMineRes.json()) as IssueSearchResult;
		expect(adminMineDeleted.data.map((i) => i.id)).toEqual([adminIssueId]);
	});

	test("GET /admin/stats excludes soft-deleted issues from active counts and reports deletedIssues", async () => {
		const res = await app.handle(
			new Request("http://localhost/admin/stats", {
				headers: { Cookie: adminCookie },
			}),
		);
		expect(res.status).toBe(200);
		const stats = (await res.json()) as AdminStats;

		// Only ownerActiveIssueId (pending) is active; 3 issues are soft-deleted
		expect(stats.totalIssues).toBe(baselineStats.totalIssues + 1);
		expect(stats.pendingIssues).toBe(baselineStats.pendingIssues + 1);
		expect(stats.inProgressIssues).toBe(baselineStats.inProgressIssues);
		expect(stats.resolvedIssues).toBe(baselineStats.resolvedIssues);
		expect(stats.deletedIssues).toBe(baselineStats.deletedIssues + 3);
	});

	test("PATCH /admin/issues/:id/status updates status for admin, rejects non-admin/guest/deleted/missing", async () => {
		// Guest -> 401
		const guestRes = await app.handle(
			new Request(`http://localhost/admin/issues/${ownerActiveIssueId}/status`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ status: "in_progress" }),
			}),
		);
		expect(guestRes.status).toBe(401);

		// Non-admin -> 401
		const userRes = await app.handle(
			new Request(`http://localhost/admin/issues/${ownerActiveIssueId}/status`, {
				method: "PATCH",
				headers: {
					Cookie: ownerCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ status: "in_progress" }),
			}),
		);
		expect(userRes.status).toBe(401);

		// Non-existent issue -> 404
		const missingRes = await app.handle(
			new Request(`http://localhost/admin/issues/${Bun.randomUUIDv7()}/status`, {
				method: "PATCH",
				headers: {
					Cookie: adminCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ status: "resolved" }),
			}),
		);
		expect(missingRes.status).toBe(404);

		// Soft-deleted issue -> 400
		const deletedRes = await app.handle(
			new Request(`http://localhost/admin/issues/${ownerIssue1Id}/status`, {
				method: "PATCH",
				headers: {
					Cookie: adminCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ status: "resolved" }),
			}),
		);
		expect(deletedRes.status).toBe(400);

		// Admin updates active issue to in_progress -> 200
		const updateRes = await app.handle(
			new Request(`http://localhost/admin/issues/${ownerActiveIssueId}/status`, {
				method: "PATCH",
				headers: {
					Cookie: adminCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ status: "in_progress" }),
			}),
		);
		expect(updateRes.status).toBe(200);
		const updated = (await updateRes.json()) as Issue;
		expect(updated.id).toBe(ownerActiveIssueId);
		expect(updated.status).toBe("in_progress");
		expect(updated.category.id).toBe(categoryId);
		expect(updated.reporter.id).toBe(ownerId);
		expect(typeof updated.likesCount).toBe("number");
		expect(typeof updated.commentsCount).toBe("number");
		expect(typeof updated.isLiked).toBe("boolean");
		expect(updated.isDeleted).toBe(false);

		// Verify stats reflect the status change
		const statsAfterRes = await app.handle(
			new Request("http://localhost/admin/stats", {
				headers: { Cookie: adminCookie },
			}),
		);
		expect(statsAfterRes.status).toBe(200);
		const statsAfter = (await statsAfterRes.json()) as AdminStats;
		expect(statsAfter.pendingIssues).toBe(baselineStats.pendingIssues);
		expect(statsAfter.inProgressIssues).toBe(baselineStats.inProgressIssues + 1);
	});
});
