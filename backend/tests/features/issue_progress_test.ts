import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { db } from "@orm/client";
import type { IssueProgressDetails } from "@schemas/issue_progress_models";
import { user } from "@tables/auth";
import { issueCategories } from "@tables/categories";
import { issues, issueUpdates } from "@tables/issues";
import { eq } from "drizzle-orm";

import { AuthUser, OptionalUser } from "@/auth/user_class";
import { IssueProgressService } from "@/features/issues/progress_service";
import { app } from "@/index";

function makeAuthUser(id: string, role: "user" | "admin", suffix: string): AuthUser {
	const now = new Date();
	return new AuthUser({
		user: {
			id,
			name: `Test ${role} ${suffix}`,
			email: `${role}-${suffix}@example.com`,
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

describe("IssueProgressService & /issues/progress routes", () => {
	const suffix = Bun.randomUUIDv7();
	const reporterId = `prog-reporter-${suffix}`;
	const contributorId = `prog-contributor-${suffix}`;
	const adminId = `prog-admin-${suffix}`;
	const categoryId = Bun.randomUUIDv7();
	const issueId = Bun.randomUUIDv7();

	const reporter = makeAuthUser(reporterId, "user", `rep-${suffix}`);
	const contributor = makeAuthUser(contributorId, "user", `con-${suffix}`);
	const admin = makeAuthUser(adminId, "admin", `adm-${suffix}`);
	const guest = new OptionalUser(null);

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

		await db.insert(issueCategories).values({
			id: categoryId,
			name: `Progress Cat ${suffix}`,
			createdAt: now,
			updatedAt: now,
		});

		await db.insert(issues).values({
			id: issueId,
			reporterId,
			categoryId,
			name: "Pothole on main street",
			description: "A".repeat(120),
			images: [],
			location: [26.6636, 87.2747],
			status: "pending",
			createdAt: now,
			updatedAt: now,
		});
	});

	afterAll(async () => {
		await db.delete(issueUpdates).where(eq(issueUpdates.issueId, issueId));
		await db.delete(issues).where(eq(issues.id, issueId));
		await db.delete(issueCategories).where(eq(issueCategories.id, categoryId));
		await db.delete(user).where(eq(user.id, reporterId));
		await db.delete(user).where(eq(user.id, contributorId));
		await db.delete(user).where(eq(user.id, adminId));
	});

	test("reporter update is auto-approved and updates issue status", async () => {
		const created = await IssueProgressService.insert(
			{
				issueId,
				title: "Work started by ward",
				description: "Crew arrived on site",
				newStatus: "in_progress",
			},
			reporter,
		);

		expect(created.review).toBe("approved");
		expect(created.newStatus).toBe("in_progress");

		const [issueRow] = await db
			.select({ status: issues.status })
			.from(issues)
			.where(eq(issues.id, issueId));
		expect(issueRow?.status).toBe("in_progress");
	});

	test("admin update is auto-approved and updates issue status", async () => {
		const created = await IssueProgressService.insert(
			{
				issueId,
				title: "Admin verified pending",
				description: "Reset to pending for verification",
				newStatus: "pending",
			},
			admin,
		);

		expect(created.review).toBe("approved");

		const [issueRow] = await db
			.select({ status: issues.status })
			.from(issues)
			.where(eq(issues.id, issueId));
		expect(issueRow?.status).toBe("pending");
	});

	test("non-reporter update starts pending and leaves issue status unchanged", async () => {
		const created = await IssueProgressService.insert(
			{
				issueId,
				title: "Citizen reports fixed",
				description: "Looks patched now",
				newStatus: "resolved",
			},
			contributor,
		);

		expect(created.review).toBe("pending");
		expect(created.reviewReason).toBeNull();

		const [issueRow] = await db
			.select({ status: issues.status })
			.from(issues)
			.where(eq(issues.id, issueId));
		expect(issueRow?.status).toBe("pending");

		// GET /issues/progress/:id returns IssueProgressDetails with author
		const res = await app.handle(new Request(`http://localhost/issues/progress/${created.id}`));
		expect(res.status).toBe(200);
		const body = (await res.json()) as IssueProgressDetails;
		expect(body.id).toBe(created.id);
		expect(body.author.id).toBe(contributorId);

		// Non-admin cannot approve
		await expect(
			IssueProgressService.approve(
				created.id,
				{ isApproved: true, reason: "Trying as user" },
				contributor,
			),
		).rejects.toMatchObject({ status: 401 });

		// Admin approves -> sets approved, stores reason, updates issue status
		const approved = await IssueProgressService.approve(
			created.id,
			{ isApproved: true, reason: "Verified on site" },
			admin,
		);
		expect(approved.review).toBe("approved");
		expect(approved.reviewReason).toBe("Verified on site");
		expect(approved.author.id).toBe(contributorId);

		const [updatedIssue] = await db
			.select({ status: issues.status })
			.from(issues)
			.where(eq(issues.id, issueId));
		expect(updatedIssue?.status).toBe("resolved");

		// Re-reviewing an already approved update throws BadRequestError (400)
		await expect(
			IssueProgressService.approve(
				created.id,
				{ isApproved: false, reason: "Changed mind" },
				admin,
			),
		).rejects.toMatchObject({ status: 400 });
	});

	test("admin rejecting pending update stores reason and leaves issue status unchanged", async () => {
		const pending = await IssueProgressService.insert(
			{
				issueId,
				title: "False alarm",
				description: "Claiming issue is pending again",
				newStatus: "pending",
			},
			contributor,
		);

		const rejected = await IssueProgressService.approve(
			pending.id,
			{ isApproved: false, reason: "Insufficient evidence" },
			admin,
		);

		expect(rejected.review).toBe("rejected");
		expect(rejected.reviewReason).toBe("Insufficient evidence");

		const [issueRow] = await db
			.select({ status: issues.status })
			.from(issues)
			.where(eq(issues.id, issueId));
		expect(issueRow?.status).toBe("resolved");
	});

	test("update, delete, and search all throw BadRequestError (400)", async () => {
		const someId = Bun.randomUUIDv7();

		await expect(
			IssueProgressService.update(someId, { title: "Nope" }, admin),
		).rejects.toMatchObject({ status: 400 });

		await expect(IssueProgressService.delete(someId, admin)).rejects.toMatchObject({
			status: 400,
		});

		await expect(
			IssueProgressService.search({ page: 1, limit: 10 }, guest),
		).rejects.toMatchObject({ status: 400 });
	});
});
