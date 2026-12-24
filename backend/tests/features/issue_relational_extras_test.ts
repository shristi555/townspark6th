import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { db } from "@orm/client";
import { issueStatusSchema, reviewStatusSchema } from "@schemas/enums";
import type { IssueCommentDetails } from "@schemas/issue_comment_models";
import {
	issueSearchFilterSchema,
	type IssueDetails,
	type IssueSearchResult,
} from "@schemas/issue_models";
import { userProfileDetailsSchema, type UserProfileDetails } from "@schemas/profile_models";
import {
	earthRadiusSchema,
	latitudeSchema,
	longitudeSchema,
	multiPointGisSchema,
} from "@schemas/utility_types/geometry_model";
import { TypeCompiler } from "@sinclair/typebox/compiler";
import { user } from "@tables/auth";
import { issueCategories } from "@tables/categories";
import { issueCommentLikes, issueComments, issueLikes, issues } from "@tables/issues";
import { eq } from "drizzle-orm";
import { t } from "elysia";

import { AuthUser, OptionalUser } from "@/auth/user_class";
import { IssueCommentService } from "@/features/comments/service";
import { issueRoutes } from "@/features/issues/routes";
import { IssueService } from "@/features/issues/service";
import { ProfileService } from "@/features/profile/service";
import { app } from "@/index";

describe("Relational query extras column qualification", () => {
	const suffix = Bun.randomUUIDv7();
	const userId = `test-user-${suffix}`;
	const categoryId = Bun.randomUUIDv7();
	const issueId = Bun.randomUUIDv7();
	const commentId = Bun.randomUUIDv7();
	const replyId = Bun.randomUUIDv7();

	const now = new Date();
	const authUser = new AuthUser({
		user: {
			id: userId,
			name: "Relational Test User",
			email: `relational-${suffix}@example.com`,
			emailVerified: true,
			image: null,
			createdAt: now,
			updatedAt: now,
			role: "user",
			banned: false,
			banReason: null,
			banExpires: null,
		},
		session: {
			id: `session-${suffix}`,
			token: `token-${suffix}`,
			userId,
			expiresAt: new Date(now.getTime() + 60_000),
			createdAt: now,
			updatedAt: now,
			ipAddress: null,
			userAgent: null,
			impersonatedBy: null,
		},
	});
	const guestUser = new OptionalUser(null);

	beforeAll(async () => {
		await db.insert(user).values({
			id: userId,
			name: "Relational Test User",
			email: `relational-${suffix}@example.com`,
			emailVerified: true,
			createdAt: now,
			updatedAt: now,
			role: "user",
		});

		await db.insert(issueCategories).values({
			id: categoryId,
			name: `Test Category ${suffix}`,
			createdAt: now,
			updatedAt: now,
		});

		await db.insert(issues).values({
			id: issueId,
			reporterId: userId,
			categoryId,
			name: `Pothole ${suffix}`,
			description: "A".repeat(120),
			images: ["issues/test-image.png"],
			location: [27.7172, 85.324],
			status: "pending",
			createdAt: now,
			updatedAt: now,
		});

		await db.insert(issueLikes).values({
			issueId,
			userId,
			createdAt: now,
		});

		await db.insert(issueComments).values([
			{
				id: commentId,
				issueId,
				userId,
				parentId: null,
				body: "Top-level comment",
				createdAt: now,
				updatedAt: now,
			},
			{
				id: replyId,
				issueId,
				userId,
				parentId: commentId,
				body: "Reply comment",
				createdAt: now,
				updatedAt: now,
			},
		]);

		await db.insert(issueCommentLikes).values([
			{ commentId, userId, createdAt: now },
			{ commentId: replyId, userId, createdAt: now },
		]);
	});

	afterAll(async () => {
		await db.delete(issues).where(eq(issues.id, issueId));
		await db.delete(issueCategories).where(eq(issueCategories.id, categoryId));
		await db.delete(user).where(eq(user.id, userId));
	});

	test("IssueService.selectById computes extras on issue, comments, and replies", async () => {
		const details = await IssueService.selectById(issueId, authUser);

		expect(details.id).toBe(issueId);
		expect(details.likesCount).toBe(1);
		expect(details.commentsCount).toBe(2);
		expect(Boolean(details.isLiked)).toBe(true);

		expect(details.comments).toHaveLength(1);
		expect(details.comments.every((c) => c.parentId === null)).toBe(true);

		const topComment = details.comments.find((c) => c.id === commentId);
		expect(topComment).toBeDefined();
		expect(topComment?.totalLikes).toBe(1);
		expect(Boolean(topComment?.isLiked)).toBe(true);

		const reply = topComment?.replies.find((r) => r.id === replyId);
		expect(reply).toBeDefined();
		expect(reply?.totalLikes).toBe(1);
		expect(Boolean(reply?.isLiked)).toBe(true);
	});

	test("IssueService.selectById returns isLiked=false for guest while preserving counts", async () => {
		const details = await IssueService.selectById(issueId, guestUser);

		expect(details.likesCount).toBe(1);
		expect(details.commentsCount).toBe(2);
		expect(Boolean(details.isLiked)).toBe(false);

		expect(details.comments).toHaveLength(1);
		expect(details.comments.every((c) => c.parentId === null)).toBe(true);

		const topComment = details.comments.find((c) => c.id === commentId);
		expect(topComment?.totalLikes).toBe(1);
		expect(Boolean(topComment?.isLiked)).toBe(false);

		const reply = topComment?.replies.find((r) => r.id === replyId);
		expect(reply?.totalLikes).toBe(1);
		expect(Boolean(reply?.isLiked)).toBe(false);
	});

	test("IssueService.search computes likesCount, commentsCount, and isLiked", async () => {
		const result = await IssueService.search(
			{
				page: 1,
				limit: 10,
				searchQuery: suffix,
				searchField: "name",
				SortField: "creation_time",
				orderByDirection: "descending",
			},
			authUser,
		);

		const found = result.data.find((item) => item.id === issueId);
		expect(found).toBeDefined();
		expect(found?.likesCount).toBe(1);
		expect(found?.commentsCount).toBe(2);
		expect(Boolean(found?.isLiked)).toBe(true);
	});

	test("IssueCommentService.selectById computes totalLikes and isLiked on comment and replies", async () => {
		const comment = await IssueCommentService.selectById(commentId, authUser);

		expect(comment.id).toBe(commentId);
		expect(comment.totalLikes).toBe(1);
		expect(Boolean(comment.isLiked)).toBe(true);

		const reply = comment.replies.find((r) => r.id === replyId);
		expect(reply).toBeDefined();
		expect(reply?.totalLikes).toBe(1);
		expect(Boolean(reply?.isLiked)).toBe(true);
	});

	test("ProfileService.getUserDetails computes totals and reportedIssues.isLiked", async () => {
		const profile = await ProfileService.getUserDetails(userId, authUser);

		expect(profile.totalIssueReported).toBe(1);
		expect(profile.totalIssueInProgress).toBe(1);
		expect(profile.totalIssueSolved).toBe(0);

		const reported = profile.reportedIssues.find((item) => item.id === issueId);
		expect(reported).toBeDefined();
		expect(Boolean(reported?.isLiked)).toBe(true);
	});

	test("numericValue with $id does not duplicate $id onto inner number branch", () => {
		expect(latitudeSchema.anyOf[1].$id).toBeUndefined();
		expect(longitudeSchema.anyOf[1].$id).toBeUndefined();
		expect(earthRadiusSchema.anyOf[1].$id).toBeUndefined();

		const latCheck = TypeCompiler.Compile(t.Ref("Latitude"), [latitudeSchema]);
		const lngCheck = TypeCompiler.Compile(t.Ref("Longitude"), [longitudeSchema]);
		const radiusCheck = TypeCompiler.Compile(t.Ref("EarthRadius"), [earthRadiusSchema]);

		expect(latCheck.Check(27.7172)).toBe(true);
		expect(lngCheck.Check(85.324)).toBe(true);
		expect(radiusCheck.Check(500)).toBe(true);
	});

	test("GET /issues/ returns 200 without stack overflow in check_Latitude or exactMirror warnings", async () => {
		const warnings: unknown[][] = [];
		const originalWarn = console.warn;
		console.warn = (...args: unknown[]) => {
			warnings.push(args);
		};
		try {
			const res = await issueRoutes.handle(new Request("http://localhost/issues/"));
			expect(res.status).toBe(200);

			const body = (await res.json()) as IssueSearchResult;
			const found = body.data.find((item) => item.id === issueId);
			expect(found).toBeDefined();
			expect(found?.location).toEqual([27.7172, 85.324]);
			expect(found?.likesCount).toBe(1);
			expect(found?.commentsCount).toBe(2);
			expect(Boolean(found?.isLiked)).toBe(false);
		} finally {
			console.warn = originalWarn;
		}

		const exactMirrorWarnings = warnings.filter((args) =>
			args.some((arg) => typeof arg === "string" && arg.includes("exactMirror")),
		);
		expect(exactMirrorWarnings).toEqual([]);
	});

	test("shared schemas declare explicit $id and emit clean $ref names without OpenAPI prefix", () => {
		expect(issueStatusSchema.$id).toBe("IssueStatus");
		expect(reviewStatusSchema.$id).toBe("ReviewStatus");
		expect(multiPointGisSchema.$id).toBe("MultiPointGis");
		expect(userProfileDetailsSchema.$id).toBe("UserProfileDetails");

		const locationRef = issueSearchFilterSchema.properties.location.anyOf[0] as {
			$ref?: string;
		};
		const statusRef = issueSearchFilterSchema.properties.status.anyOf[0] as {
			$ref?: string;
		};
		expect(locationRef.$ref).toBe("MultiPointGis");
		expect(statusRef.$ref).toBe("IssueStatus");
	});

	test("GET /issues/:id returns 200 with cleaned fields, encoded booleans, and nested comments", async () => {
		const res = await app.handle(new Request(`http://localhost/issues/${issueId}`));
		expect(res.status).toBe(200);

		const body = (await res.json()) as IssueDetails;
		expect(body.id).toBe(issueId);
		expect(body.likesCount).toBe(1);
		expect(body.commentsCount).toBe(2);
		expect(body.isLiked).toBe(false);
		expect("email" in body.reporter).toBe(false);

		const topComment = body.comments.find((c) => c.id === commentId);
		expect(topComment).toBeDefined();
		expect(topComment?.totalLikes).toBe(1);
		expect(topComment?.isLiked).toBe(false);

		const reply = topComment?.replies.find((r) => r.id === replyId);
		expect(reply).toBeDefined();
		expect(reply?.totalLikes).toBe(1);
		expect(reply?.isLiked).toBe(false);
	});

	test("GET /comments/:id returns 200 with nested replies", async () => {
		const res = await app.handle(new Request(`http://localhost/comments/${commentId}`));
		expect(res.status).toBe(200);

		const body = (await res.json()) as IssueCommentDetails;
		expect(body.id).toBe(commentId);
		expect(body.totalLikes).toBe(1);
		expect(body.isLiked).toBe(false);

		const reply = body.replies.find((r) => r.id === replyId);
		expect(reply).toBeDefined();
		expect(reply?.totalLikes).toBe(1);
		expect(reply?.isLiked).toBe(false);
	});

	test("GET /profile/:id returns 200 with reportedIssues", async () => {
		const res = await app.handle(new Request(`http://localhost/profile/${userId}`));
		expect(res.status).toBe(200);

		const body = (await res.json()) as UserProfileDetails;
		expect(body.totalIssueReported).toBe(1);
		expect(body.reportedIssues.some((item) => item.id === issueId)).toBe(true);
	});
});
