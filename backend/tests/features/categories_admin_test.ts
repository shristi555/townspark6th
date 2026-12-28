import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { db } from "@orm/client";
import type { IssueCategory, IssueCategoryDetails } from "@schemas/category_models";
import type { IssueSearchResult } from "@schemas/issue_models";
import { user } from "@tables/auth";
import { issueCategories } from "@tables/categories";
import { issues } from "@tables/issues";
import { municipalities } from "@tables/locations";
import { eq, inArray } from "drizzle-orm";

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
	formData.append("password", "CatAdminTest123!");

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

describe("Admin Category Management & Issue Filtering", () => {
	const suffix = Bun.randomUUIDv7();
	const createdCategoryIds: string[] = [];
	const muni1Id = Bun.randomUUIDv7();
	const muni2Id = Bun.randomUUIDv7();
	const muni3Id = Bun.randomUUIDv7();

	const issuePendingId = Bun.randomUUIDv7();
	const issueInProgressId = Bun.randomUUIDv7();
	const issueResolvedId = Bun.randomUUIDv7();
	const issueDeletedInCat1Id = Bun.randomUUIDv7();
	const issueInCat2Id = Bun.randomUUIDv7();
	const issueDeletedInCat2Id = Bun.randomUUIDv7();
	const issueSoftDeletedOnlyCatId = Bun.randomUUIDv7();
	const allIssueIds = [
		issuePendingId,
		issueInProgressId,
		issueResolvedId,
		issueDeletedInCat1Id,
		issueInCat2Id,
		issueDeletedInCat2Id,
		issueSoftDeletedOnlyCatId,
	];

	let regularUserId = "";
	let regularUserCookie = "";
	let adminUserId = "";
	let adminUserCookie = "";

	let cat1Id = "";
	const cat1Name = `Drainage ${suffix}`;
	let cat2Id = "";
	const cat2Name = `Streetlights ${suffix}`;

	beforeAll(async () => {
		const regular = await signupForCookie(
			`cat-user-${suffix}@example.com`,
			`Cat User ${suffix}`,
			"user",
		);
		regularUserId = regular.userId;
		regularUserCookie = regular.cookieHeader;

		const admin = await signupForCookie(
			`cat-admin-${suffix}@example.com`,
			`Cat Admin ${suffix}`,
			"admin",
		);
		adminUserId = admin.userId;
		adminUserCookie = admin.cookieHeader;

		const now = new Date();
		await db.insert(municipalities).values([
			{
				id: muni1Id,
				name: `Muni One ${suffix}`,
				location: [26.66, 87.27],
				createdAt: now,
				updatedAt: now,
			},
			{
				id: muni2Id,
				name: `Muni Two ${suffix}`,
				location: [26.67, 87.28],
				createdAt: now,
				updatedAt: now,
			},
			{
				id: muni3Id,
				name: `Muni Three ${suffix}`,
				location: [26.68, 87.29],
				createdAt: now,
				updatedAt: now,
			},
		]);
	});

	afterAll(async () => {
		await db.delete(issues).where(inArray(issues.id, allIssueIds));
		if (createdCategoryIds.length > 0) {
			await db.delete(issueCategories).where(inArray(issueCategories.id, createdCategoryIds));
		}
		await db
			.delete(municipalities)
			.where(inArray(municipalities.id, [muni1Id, muni2Id, muni3Id]));
		await db.delete(user).where(inArray(user.id, [regularUserId, adminUserId].filter(Boolean)));
	});

	test("POST /categories rejects guest (401), non-admin (401), short/whitespace names, and duplicates (400); trims whitespace for admin (201)", async () => {
		// Guest -> 401
		const guestRes = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name: cat1Name }),
			}),
		);
		expect(guestRes.status).toBe(401);

		// Regular non-admin user -> 401
		const userRes = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: regularUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: cat1Name }),
			}),
		);
		expect(userRes.status).toBe(401);

		// Too short (< 2 chars) -> 422
		const shortRes = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: "X" }),
			}),
		);
		expect(shortRes.status).toBe(422);

		// Whitespace-only (>= 2 chars raw, empty after trim) -> 400
		const whitespaceRes = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: "    " }),
			}),
		);
		expect(whitespaceRes.status).toBe(400);

		// Admin creates cat1 with surrounding whitespace -> 201 and trimmed
		const createRes1 = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: `  ${cat1Name}  ` }),
			}),
		);
		expect(createRes1.status).toBe(201);
		const created1 = (await createRes1.json()) as IssueCategory;
		expect(created1.name).toBe(cat1Name);
		cat1Id = created1.id;
		createdCategoryIds.push(cat1Id);

		// Exact duplicate -> 400
		const dupExactRes = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: cat1Name }),
			}),
		);
		expect(dupExactRes.status).toBe(400);

		// Case-insensitive duplicate with whitespace -> 400
		const dupCaseRes = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: `  ${cat1Name.toUpperCase()}  ` }),
			}),
		);
		expect(dupCaseRes.status).toBe(400);

		// Create second category for cross-category filtering
		const createRes2 = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: cat2Name }),
			}),
		);
		expect(createRes2.status).toBe(201);
		const created2 = (await createRes2.json()) as IssueCategory;
		cat2Id = created2.id;
		createdCategoryIds.push(cat2Id);
	});

	test("GET /categories/:id returns accurate stats excluding soft-deleted issues", async () => {
		const now = new Date();
		await db.insert(issues).values([
			{
				id: issuePendingId,
				reporterId: regularUserId,
				categoryId: cat1Id,
				municipalityId: muni1Id,
				name: `Cat1 pending ${suffix}`,
				description: "A".repeat(120),
				images: [],
				location: [26.66, 87.27],
				status: "pending",
				isDeleted: false,
				createdAt: now,
				updatedAt: now,
			},
			{
				id: issueInProgressId,
				reporterId: regularUserId,
				categoryId: cat1Id,
				municipalityId: muni2Id,
				name: `Cat1 in progress ${suffix}`,
				description: "B".repeat(120),
				images: [],
				location: [26.67, 87.28],
				status: "in_progress",
				isDeleted: false,
				createdAt: now,
				updatedAt: now,
			},
			{
				id: issueResolvedId,
				reporterId: regularUserId,
				categoryId: cat1Id,
				municipalityId: muni1Id,
				name: `Cat1 resolved ${suffix}`,
				description: "C".repeat(120),
				images: [],
				location: [26.66, 87.27],
				status: "resolved",
				isDeleted: false,
				createdAt: now,
				updatedAt: now,
			},
			{
				// Soft-deleted issue in muni3 — must NOT count toward totalIssues, solvedIssues, or totalMunicipalities
				id: issueDeletedInCat1Id,
				reporterId: regularUserId,
				categoryId: cat1Id,
				municipalityId: muni3Id,
				name: `Cat1 deleted ${suffix}`,
				description: "D".repeat(120),
				images: [],
				location: [26.68, 87.29],
				status: "resolved",
				isDeleted: true,
				deleteReason: "Duplicate report",
				deletedAt: now,
				deletedBy: adminUserId,
				createdAt: now,
				updatedAt: now,
			},
			{
				id: issueInCat2Id,
				reporterId: regularUserId,
				categoryId: cat2Id,
				municipalityId: muni2Id,
				name: `Cat2 pending ${suffix}`,
				description: "E".repeat(120),
				images: [],
				location: [26.67, 87.28],
				status: "pending",
				isDeleted: false,
				createdAt: now,
				updatedAt: now,
			},
			{
				id: issueDeletedInCat2Id,
				reporterId: regularUserId,
				categoryId: cat2Id,
				municipalityId: muni3Id,
				name: `Cat2 deleted ${suffix}`,
				description: "F".repeat(120),
				images: [],
				location: [26.68, 87.29],
				status: "in_progress",
				isDeleted: true,
				deleteReason: "Removed spam",
				deletedAt: now,
				deletedBy: adminUserId,
				createdAt: now,
				updatedAt: now,
			},
		]);

		const res1 = await app.handle(new Request(`http://localhost/categories/${cat1Id}`));
		expect(res1.status).toBe(200);
		const details1 = (await res1.json()) as IssueCategoryDetails;
		expect(details1.id).toBe(cat1Id);
		expect(details1.name).toBe(cat1Name);
		expect(details1.totalIssues).toBe(3);
		expect(details1.solvedIssues).toBe(1);
		expect(details1.pendingIssues).toBe(2);
		expect(details1.totalMunicipalities).toBe(2);

		const res2 = await app.handle(new Request(`http://localhost/categories/${cat2Id}`));
		expect(res2.status).toBe(200);
		const details2 = (await res2.json()) as IssueCategoryDetails;
		expect(details2.totalIssues).toBe(1);
		expect(details2.solvedIssues).toBe(0);
		expect(details2.pendingIssues).toBe(1);
		expect(details2.totalMunicipalities).toBe(1);
	});

	test("GET /issues filters accurately by categoryId, category name, and status while excluding soft-deleted issues", async () => {
		// Filter by categoryId (no status filter -> returns all 3 active statuses, excludes deleted)
		const byCatIdRes = await app.handle(
			new Request(`http://localhost/issues?categoryId=${cat1Id}&limit=50`),
		);
		expect(byCatIdRes.status).toBe(200);
		const byCatId = (await byCatIdRes.json()) as IssueSearchResult;
		const byCatIdIds = byCatId.data.map((i) => i.id);
		expect(byCatIdIds).toHaveLength(3);
		expect(byCatIdIds).toContain(issuePendingId);
		expect(byCatIdIds).toContain(issueInProgressId);
		expect(byCatIdIds).toContain(issueResolvedId);
		expect(byCatIdIds).not.toContain(issueDeletedInCat1Id);
		expect(byCatIdIds).not.toContain(issueInCat2Id);

		// Filter by category name (case-insensitive)
		const byCatNameRes = await app.handle(
			new Request(
				`http://localhost/issues?category=${encodeURIComponent(cat2Name.toLowerCase())}&limit=50`,
			),
		);
		expect(byCatNameRes.status).toBe(200);
		const byCatName = (await byCatNameRes.json()) as IssueSearchResult;
		expect(byCatName.data.map((i) => i.id)).toEqual([issueInCat2Id]);

		// Filter by status=in_progress with searchQuery=suffix
		const byStatusRes = await app.handle(
			new Request(
				`http://localhost/issues?searchQuery=${encodeURIComponent(suffix)}&status=in_progress&limit=50`,
			),
		);
		expect(byStatusRes.status).toBe(200);
		const byStatus = (await byStatusRes.json()) as IssueSearchResult;
		expect(byStatus.data.map((i) => i.id)).toEqual([issueInProgressId]);

		// Combined categoryId + status=resolved
		const combinedRes = await app.handle(
			new Request(`http://localhost/issues?categoryId=${cat1Id}&status=resolved&limit=50`),
		);
		expect(combinedRes.status).toBe(200);
		const combined = (await combinedRes.json()) as IssueSearchResult;
		expect(combined.data.map((i) => i.id)).toEqual([issueResolvedId]);
	});

	test("PATCH /categories/:id enforces admin auth, validation, duplicate checks (409), case-only renames, and no-op updates (200)", async () => {
		const unknownId = Bun.randomUUIDv7();

		// Guest -> 401 (both existing and unknown IDs)
		const guestRes = await app.handle(
			new Request(`http://localhost/categories/${cat1Id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name: `Renamed ${suffix}` }),
			}),
		);
		expect(guestRes.status).toBe(401);

		const guestUnknownRes = await app.handle(
			new Request(`http://localhost/categories/${unknownId}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name: `Renamed ${suffix}` }),
			}),
		);
		expect(guestUnknownRes.status).toBe(401);

		// Regular non-admin user -> 401 (both existing and unknown IDs)
		const userRes = await app.handle(
			new Request(`http://localhost/categories/${cat1Id}`, {
				method: "PATCH",
				headers: {
					Cookie: regularUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: `Renamed ${suffix}` }),
			}),
		);
		expect(userRes.status).toBe(401);

		const userUnknownRes = await app.handle(
			new Request(`http://localhost/categories/${unknownId}`, {
				method: "PATCH",
				headers: {
					Cookie: regularUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: `Renamed ${suffix}` }),
			}),
		);
		expect(userUnknownRes.status).toBe(401);

		// Admin with nonexistent ID -> 404
		const notFoundRes = await app.handle(
			new Request(`http://localhost/categories/${unknownId}`, {
				method: "PATCH",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: `Missing ${suffix}` }),
			}),
		);
		expect(notFoundRes.status).toBe(404);

		// Create dedicated category for edit tests
		const editCatInitialName = `Parks ${suffix}`;
		const createEditCatRes = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: editCatInitialName }),
			}),
		);
		expect(createEditCatRes.status).toBe(201);
		const editCat = (await createEditCatRes.json()) as IssueCategory;
		createdCategoryIds.push(editCat.id);

		// Missing name ({}) -> 400
		const missingNameRes = await app.handle(
			new Request(`http://localhost/categories/${editCat.id}`, {
				method: "PATCH",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({}),
			}),
		);
		expect(missingNameRes.status).toBe(400);

		// Whitespace-only -> 400
		const whitespaceRes = await app.handle(
			new Request(`http://localhost/categories/${editCat.id}`, {
				method: "PATCH",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: "   " }),
			}),
		);
		expect(whitespaceRes.status).toBe(400);

		// Too short (< 2 chars) -> 422
		const shortRes = await app.handle(
			new Request(`http://localhost/categories/${editCat.id}`, {
				method: "PATCH",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: "A" }),
			}),
		);
		expect(shortRes.status).toBe(422);

		// Duplicate of another category (exact) -> 409
		const dupExactRes = await app.handle(
			new Request(`http://localhost/categories/${editCat.id}`, {
				method: "PATCH",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: cat1Name }),
			}),
		);
		expect(dupExactRes.status).toBe(409);

		// Duplicate of another category (different case) -> 409
		const dupCaseRes = await app.handle(
			new Request(`http://localhost/categories/${editCat.id}`, {
				method: "PATCH",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: cat1Name.toUpperCase() }),
			}),
		);
		expect(dupCaseRes.status).toBe(409);

		// Same name (no-op) -> 200
		const noopRes = await app.handle(
			new Request(`http://localhost/categories/${editCat.id}`, {
				method: "PATCH",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: editCatInitialName }),
			}),
		);
		expect(noopRes.status).toBe(200);
		const noopData = (await noopRes.json()) as IssueCategory;
		expect(noopData.name).toBe(editCatInitialName);

		// Case-only rename with surrounding whitespace -> 200 and trimmed
		const caseRenamed = `PARKS ${suffix}`;
		const caseRenameRes = await app.handle(
			new Request(`http://localhost/categories/${editCat.id}`, {
				method: "PATCH",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: `  ${caseRenamed}  ` }),
			}),
		);
		expect(caseRenameRes.status).toBe(200);
		const caseRenamedData = (await caseRenameRes.json()) as IssueCategory;
		expect(caseRenamedData.name).toBe(caseRenamed);
	});

	test("DELETE /categories/:id enforces admin auth, blocks when active or soft-deleted issues exist (409), and deletes unattached categories (200)", async () => {
		const unknownId = Bun.randomUUIDv7();

		// Guest -> 401 (both existing and unknown IDs)
		const guestRes = await app.handle(
			new Request(`http://localhost/categories/${cat1Id}`, {
				method: "DELETE",
			}),
		);
		expect(guestRes.status).toBe(401);

		const guestUnknownRes = await app.handle(
			new Request(`http://localhost/categories/${unknownId}`, {
				method: "DELETE",
			}),
		);
		expect(guestUnknownRes.status).toBe(401);

		// Regular non-admin user -> 401 (both existing and unknown IDs)
		const userRes = await app.handle(
			new Request(`http://localhost/categories/${cat1Id}`, {
				method: "DELETE",
				headers: { Cookie: regularUserCookie },
			}),
		);
		expect(userRes.status).toBe(401);

		const userUnknownRes = await app.handle(
			new Request(`http://localhost/categories/${unknownId}`, {
				method: "DELETE",
				headers: { Cookie: regularUserCookie },
			}),
		);
		expect(userUnknownRes.status).toBe(401);

		// Admin with nonexistent ID -> 404
		const notFoundRes = await app.handle(
			new Request(`http://localhost/categories/${unknownId}`, {
				method: "DELETE",
				headers: { Cookie: adminUserCookie },
			}),
		);
		expect(notFoundRes.status).toBe(404);

		// Admin deleting category with active + soft-deleted issues -> 409
		const attachedRes = await app.handle(
			new Request(`http://localhost/categories/${cat1Id}`, {
				method: "DELETE",
				headers: { Cookie: adminUserCookie },
			}),
		);
		expect(attachedRes.status).toBe(409);
		const attachedErr = (await attachedRes.json()) as { message: string };
		expect(attachedErr.message).toContain("still attached");

		// Verify cat1 still exists
		const cat1StillExists = await app.handle(
			new Request(`http://localhost/categories/${cat1Id}`),
		);
		expect(cat1StillExists.status).toBe(200);

		// Create a category with ONLY a soft-deleted issue -> 409 mentioning archived issue(s)
		const softOnlyCatRes = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: `Archived Only ${suffix}` }),
			}),
		);
		expect(softOnlyCatRes.status).toBe(201);
		const softOnlyCat = (await softOnlyCatRes.json()) as IssueCategory;
		createdCategoryIds.push(softOnlyCat.id);

		const now = new Date();
		await db.insert(issues).values({
			id: issueSoftDeletedOnlyCatId,
			reporterId: regularUserId,
			categoryId: softOnlyCat.id,
			municipalityId: muni1Id,
			name: `Soft-deleted only issue ${suffix}`,
			description: "S".repeat(120),
			images: [],
			location: [26.66, 87.27],
			status: "pending",
			isDeleted: true,
			deleteReason: "Test archived",
			deletedAt: now,
			deletedBy: adminUserId,
			createdAt: now,
			updatedAt: now,
		});

		const softOnlyDeleteRes = await app.handle(
			new Request(`http://localhost/categories/${softOnlyCat.id}`, {
				method: "DELETE",
				headers: { Cookie: adminUserCookie },
			}),
		);
		expect(softOnlyDeleteRes.status).toBe(409);
		const softOnlyErr = (await softOnlyDeleteRes.json()) as { message: string };
		expect(softOnlyErr.message).toContain("archived");

		const softOnlyStillExists = await app.handle(
			new Request(`http://localhost/categories/${softOnlyCat.id}`),
		);
		expect(softOnlyStillExists.status).toBe(200);

		// Create an unattached category and delete it -> 200
		const emptyCatRes = await app.handle(
			new Request("http://localhost/categories", {
				method: "POST",
				headers: {
					Cookie: adminUserCookie,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: `Deletable ${suffix}` }),
			}),
		);
		expect(emptyCatRes.status).toBe(201);
		const emptyCat = (await emptyCatRes.json()) as IssueCategory;
		createdCategoryIds.push(emptyCat.id);

		const deleteRes = await app.handle(
			new Request(`http://localhost/categories/${emptyCat.id}`, {
				method: "DELETE",
				headers: { Cookie: adminUserCookie },
			}),
		);
		expect(deleteRes.status).toBe(200);
		const deleteBody = (await deleteRes.json()) as { success: boolean; message: string };
		expect(deleteBody.success).toBe(true);

		// Verify deleted category returns 404
		const afterDeleteGet = await app.handle(
			new Request(`http://localhost/categories/${emptyCat.id}`),
		);
		expect(afterDeleteGet.status).toBe(404);
	});
});
