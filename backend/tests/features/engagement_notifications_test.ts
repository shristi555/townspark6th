import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import type { IssueCategory } from "@database/typebox_types/category_model";
import type {
	IssueCommentItem,
	IssueCommentListResponse,
	MarkNotificationsReadResponse,
	NotificationListResponse,
	ToggleCommentHelpfulResponse,
	ToggleIssueLikeResponse,
} from "@database/typebox_types/engagement_model";
import type { IssueDetail } from "@database/typebox_types/issue_model";
import type { Municipality, Ward } from "@database/typebox_types/location_model";

import { deleteUserByEmail } from "../utils/db_utils";
import { type TestActor, createTestActor } from "../utils/get_actors";

describe("Engagement (Likes, Comments, Helpful Votes) & Notifications API", () => {
	let admin: TestActor;
	let socialWorker: TestActor;
	let reporter: TestActor;
	let citizen: TestActor;
	let municipalityId: string;
	let wardId: string;
	let categoryId: string;
	let issueId: string;
	const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);

	beforeAll(async () => {
		admin = await createTestActor("admin", "engnot");
		socialWorker = await createTestActor("social_worker", "engnot_sw");
		reporter = await createTestActor("citizen", "engnot_rep");
		citizen = await createTestActor("citizen", "engnot_cit");

		const muniRes = await admin.json<Municipality>("/municipalities", "POST", {
			slug: `en-muni-${suffix}`,
			name: "EN Metro",
			shortName: "EN",
			centerLatitude: 27.67,
			centerLongitude: 85.31,
			totalWards: 10,
		});
		municipalityId = muniRes.data.id;

		const wardRes = await admin.json<Ward>("/wards", "POST", {
			municipalityId,
			wardNumber: 5,
			neighborhoodLabel: "Lagankhel EN",
		});
		wardId = wardRes.data.id;

		const catRes = await admin.json<IssueCategory>("/categories", "POST", {
			slug: `en_lights_${suffix}`,
			name: "Streetlights EN",
			shortName: "Lights",
			iconName: "lightbulb",
		});
		categoryId = catRes.data.id;

		const created = await reporter.multipart<IssueDetail>("/issues", "POST", {
			categoryId,
			municipalityId,
			wardId,
			title: "Broken streetlights along Lagankhel road",
			description: "Three consecutive streetlamps have been out for a week.",
			latitude: 27.667,
			longitude: 85.322,
		});
		issueId = created.data.id;
	});

	afterAll(async () => {
		if (issueId) await admin.json(`/issues/${issueId}`, "DELETE");
		if (categoryId) await admin.json(`/categories/${categoryId}`, "DELETE");
		if (wardId) await admin.json(`/wards/${wardId}`, "DELETE");
		if (municipalityId) await admin.json(`/municipalities/${municipalityId}`, "DELETE");
		await deleteUserByEmail(admin.email);
		await deleteUserByEmail(socialWorker.email);
		await deleteUserByEmail(reporter.email);
		await deleteUserByEmail(citizen.email);
	});

	test("toggles issue likes and synchronizes likesCount", async () => {
		const like1 = await citizen.json<ToggleIssueLikeResponse>(
			`/issues/${issueId}/like`,
			"POST",
		);
		expect(like1.status).toBe(200);
		expect(like1.data.isLiked).toBe(true);
		expect(like1.data.likesCount).toBe(1);

		const like2 = await citizen.json<ToggleIssueLikeResponse>(
			`/issues/${issueId}/like`,
			"POST",
		);
		expect(like2.status).toBe(200);
		expect(like2.data.isLiked).toBe(false);
		expect(like2.data.likesCount).toBe(0);
	});

	test("comments, replies, official notice RBAC, helpful votes, soft-delete, and notifications", async () => {
		// Citizen cannot post an official notice -> 403
		const forbiddenOfficial = await citizen.json(`/issues/${issueId}/comments`, "POST", {
			body: "Trying to impersonate official notice",
			isOfficialNotice: true,
		});
		expect(forbiddenOfficial.status).toBe(403);

		// Social worker posts an official notice -> 201 and triggers notification to reporter
		const officialRes = await socialWorker.json<IssueCommentItem>(
			`/issues/${issueId}/comments`,
			"POST",
			{
				body: "Electrical team scheduled for inspection tomorrow morning.",
				isOfficialNotice: true,
			},
		);
		expect(officialRes.status).toBe(201);
		expect(officialRes.data.isOfficialNotice).toBe(true);

		// Citizen posts a top-level comment and reporter replies
		const topComment = await citizen.json<IssueCommentItem>(
			`/issues/${issueId}/comments`,
			"POST",
			{
				body: "Also dark near the crosswalk.",
			},
		);
		expect(topComment.status).toBe(201);

		const reply = await reporter.json<IssueCommentItem>(`/issues/${issueId}/comments`, "POST", {
			body: "Thanks for confirming!",
			parentCommentId: topComment.data.id,
		});
		expect(reply.status).toBe(201);
		expect(reply.data.parentCommentId).toBe(topComment.data.id);

		// Cannot reply to a reply (only top-level parent allowed) -> 400
		const nestedReply = await citizen.json(`/issues/${issueId}/comments`, "POST", {
			body: "Too deep",
			parentCommentId: reply.data.id,
		});
		expect(nestedReply.status).toBe(400);

		// Toggle helpful vote on official comment
		const vote1 = await citizen.json<ToggleCommentHelpfulResponse>(
			`/issues/${issueId}/comments/${officialRes.data.id}/helpful`,
			"POST",
		);
		expect(vote1.status).toBe(200);
		expect(vote1.data.isHelpful).toBe(true);
		expect(vote1.data.helpfulCount).toBe(1);

		// List comments with nested replies & officialOnly filter
		const listAll = await citizen.json<IssueCommentListResponse>(
			`/issues/${issueId}/comments?includeReplies=true`,
			"GET",
		);
		expect(listAll.status).toBe(200);
		expect(listAll.data.data.length).toBe(2);
		const parentItem = listAll.data.data.find((c) => c.id === topComment.data.id);
		expect(parentItem?.replies?.length).toBe(1);

		const listOfficial = await citizen.json<IssueCommentListResponse>(
			`/issues/${issueId}/comments?officialOnly=true`,
			"GET",
		);
		expect(listOfficial.status).toBe(200);
		expect(listOfficial.data.data.length).toBe(1);

		// Soft-deleting parent comment also soft-deletes its reply and decrements commentsCount by 2
		const delRes = await citizen.json(
			`/issues/${issueId}/comments/${topComment.data.id}`,
			"DELETE",
		);
		expect(delRes.status).toBe(200);

		const issueAfterDel = await reporter.json<IssueDetail>(`/issues/${issueId}`, "GET");
		expect(issueAfterDel.data.commentsCount).toBe(1); // Only the official comment remains

		// Reporter received official_comment_posted notification and can mark it read
		const notifList = await reporter.json<NotificationListResponse>(
			"/notifications?unreadOnly=true",
			"GET",
		);
		expect(notifList.status).toBe(200);
		expect(notifList.data.unreadCount).toBeGreaterThanOrEqual(1);
		expect(
			notifList.data.data.some((n) => n.notificationType === "official_comment_posted"),
		).toBe(true);

		const markRead = await reporter.json<MarkNotificationsReadResponse>(
			"/notifications/mark-read",
			"POST",
			{ markAll: true },
		);
		expect(markRead.status).toBe(200);
		expect(markRead.data.updatedCount).toBeGreaterThanOrEqual(1);
		expect(markRead.data.unreadCount).toBe(0);
	});
});
