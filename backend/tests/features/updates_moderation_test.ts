import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import type { IssueCategory } from "@database/typebox_types/category_model";
import type {
	CommandTelemetryResponse,
	IssueDetail,
	IssueUpdateTimelineItem,
	ModerationQueueListResponse,
} from "@database/typebox_types/issue_model";
import type { Municipality, Ward } from "@database/typebox_types/location_model";

import { deleteUserByEmail } from "../utils/db_utils";
import { type TestActor, createTestActor } from "../utils/get_actors";
import { buildTestImageFile } from "../utils/utils";

describe("Progress Updates, Officer Jurisdictions, Moderation Queue & Telemetry API", () => {
	let admin: TestActor;
	let officerInScope: TestActor;
	let officerOutOfScope: TestActor;
	let reporter: TestActor;
	let contributor: TestActor;
	let municipalityId: string;
	let wardInScopeId: string;
	let wardOtherId: string;
	let categoryId: string;
	let issueId: string;
	const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);

	beforeAll(async () => {
		admin = await createTestActor("admin", "updmod");
		officerInScope = await createTestActor("municipal_officer", "updmod_in");
		officerOutOfScope = await createTestActor("municipal_officer", "updmod_out");
		reporter = await createTestActor("citizen", "updmod_rep");
		contributor = await createTestActor("citizen", "updmod_con");

		const muniRes = await admin.json<Municipality>("/municipalities", "POST", {
			slug: `um-muni-${suffix}`,
			name: "UM Metro",
			shortName: "UM",
			centerLatitude: 27.68,
			centerLongitude: 85.32,
			totalWards: 10,
		});
		municipalityId = muniRes.data.id;

		const w1 = await admin.json<Ward>("/wards", "POST", {
			municipalityId,
			wardNumber: 1,
			neighborhoodLabel: "Ward 1 UM",
			officeDeskName: "Ward 1 Infrastructure Desk",
		});
		wardInScopeId = w1.data.id;

		const w2 = await admin.json<Ward>("/wards", "POST", {
			municipalityId,
			wardNumber: 2,
			neighborhoodLabel: "Ward 2 UM",
			officeDeskName: "Ward 2 Desk",
		});
		wardOtherId = w2.data.id;

		const cat = await admin.json<IssueCategory>("/categories", "POST", {
			slug: `um_roads_${suffix}`,
			name: "Roads UM",
			shortName: "Roads",
			iconName: "traffic",
		});
		categoryId = cat.data.id;

		// Assign jurisdictions
		await admin.json("/jurisdictions", "POST", {
			userId: officerInScope.userId,
			municipalityId,
			wardId: wardInScopeId,
			departmentLabel: "Ward 1 Roads Desk",
			canDirectOverride: true,
		});
		await admin.json("/jurisdictions", "POST", {
			userId: officerOutOfScope.userId,
			municipalityId,
			wardId: wardOtherId,
			departmentLabel: "Ward 2 Desk",
			canDirectOverride: true,
		});

		// Reporter creates an issue in Ward 1
		const created = await reporter.multipart<IssueDetail>("/issues", "POST", {
			categoryId,
			municipalityId,
			wardId: wardInScopeId,
			title: "Deep pothole blocking Kupondole lane",
			description: "Large pothole near the junction causing motorbike accidents.",
			latitude: 27.681,
			longitude: 85.318,
		});
		issueId = created.data.id;
	});

	afterAll(async () => {
		if (issueId) await admin.json(`/issues/${issueId}`, "DELETE");
		if (categoryId) await admin.json(`/categories/${categoryId}`, "DELETE");
		if (wardInScopeId) await admin.json(`/wards/${wardInScopeId}`, "DELETE");
		if (wardOtherId) await admin.json(`/wards/${wardOtherId}`, "DELETE");
		if (municipalityId) await admin.json(`/municipalities/${municipalityId}`, "DELETE");
		await deleteUserByEmail(admin.email);
		await deleteUserByEmail(officerInScope.email);
		await deleteUserByEmail(officerOutOfScope.email);
		await deleteUserByEmail(reporter.email);
		await deleteUserByEmail(contributor.email);
	});

	test("original reporter update auto-approves and transitions status immediately", async () => {
		// Reporter cannot set acknowledged/rejected
		const forbiddenAck = await reporter.multipart(`/issues/${issueId}/updates`, "POST", {
			progressSignal: "work_underway",
			proposedStatus: "acknowledged",
		});
		expect(forbiddenAck.status).toBe(403);

		// Reporter progress update with work_underway -> auto_approved & transitions to in_progress
		const updateRes = await reporter.multipart<IssueUpdateTimelineItem>(
			`/issues/${issueId}/updates`,
			"POST",
			{
				progressSignal: "work_underway",
				note: "Excavation crew arrived this morning.",
			},
		);
		expect(updateRes.status).toBe(201);
		expect(updateRes.data.updateType).toBe("reporter_progress");
		expect(updateRes.data.verificationStatus).toBe("auto_approved");
		expect(updateRes.data.proposedStatus).toBe("in_progress");

		const detail = await reporter.json<IssueDetail>(`/issues/${issueId}`, "GET");
		expect(detail.data.status).toBe("in_progress");
		expect(detail.data.inProgressAt).not.toBeNull();
	});

	test("community update enters moderation queue, enforces officer scope, supports reject & approve + telemetry", async () => {
		const proof = await buildTestImageFile();
		const req1 = await contributor.multipart<IssueUpdateTimelineItem>(
			`/issues/${issueId}/updates`,
			"POST",
			{
				progressSignal: "appears_resolved",
				note: "Road has been patched with asphalt.",
				photos: [proof],
			},
		);
		expect(req1.status).toBe(201);
		expect(req1.data.updateType).toBe("community_request");
		expect(req1.data.verificationStatus).toBe("pending");
		expect(req1.data.attachments.length).toBe(1);

		// Appears in contributor's /users/me/update-requests
		const myReqs = await contributor.json<ModerationQueueListResponse>(
			"/users/me/update-requests?verificationStatus=pending",
			"GET",
		);
		expect(myReqs.status).toBe(200);
		expect(myReqs.data.data.some((u) => u.id === req1.data.id)).toBe(true);

		// Out-of-scope officer sees 0 items in queue and gets 403 on review
		const outQueue = await officerOutOfScope.json<ModerationQueueListResponse>(
			`/moderation/updates?verificationStatus=pending&issueId=${issueId}`,
			"GET",
		);
		expect(outQueue.status).toBe(200);
		expect(outQueue.data.data.length).toBe(0);

		const outReview = await officerOutOfScope.json(
			`/moderation/updates/${req1.data.id}/review`,
			"POST",
			{
				decision: "approved",
			},
		);
		expect(outReview.status).toBe(403);

		// In-scope officer sees the pending item in queue & telemetry
		const inQueue = await officerInScope.json<ModerationQueueListResponse>(
			`/moderation/updates?verificationStatus=pending&sortBy=community_impact&issueId=${issueId}`,
			"GET",
		);
		expect(inQueue.status).toBe(200);
		expect(inQueue.data.data.length).toBe(1);

		const telemetry = await officerInScope.json<CommandTelemetryResponse>(
			`/moderation/telemetry?municipalityId=${municipalityId}`,
			"GET",
		);
		expect(telemetry.status).toBe(200);
		expect(telemetry.data.awaitingVerificationCount).toBe(1);
		expect(telemetry.data.issuesWithPendingRequestsCount).toBe(1);
		expect(telemetry.data.byStatus.in_progress).toBe(1);

		// Reject without rejectionReason -> 400
		const badReject = await officerInScope.json(
			`/moderation/updates/${req1.data.id}/review`,
			"POST",
			{ decision: "rejected" },
		);
		expect(badReject.status).toBe(400);

		// Reject with rejectionReason -> keeps issue status in_progress & decrements pendingRequestsCount
		const rejectRes = await officerInScope.json<IssueUpdateTimelineItem>(
			`/moderation/updates/${req1.data.id}/review`,
			"POST",
			{
				decision: "rejected",
				rejectionReason: "insufficient_photo_proof",
				municipalNote: "Please upload a clearer daylight photo.",
			},
		);
		expect(rejectRes.status).toBe(200);
		expect(rejectRes.data.verificationStatus).toBe("rejected");
		expect(rejectRes.data.rejectionReason).toBe("insufficient_photo_proof");

		const afterReject = await reporter.json<IssueDetail>(`/issues/${issueId}`, "GET");
		expect(afterReject.data.status).toBe("in_progress");
		expect(afterReject.data.pendingRequestsCount).toBe(0);

		// Second request approved -> transitions issue to resolved
		const req2 = await contributor.multipart<IssueUpdateTimelineItem>(
			`/issues/${issueId}/updates`,
			"POST",
			{
				progressSignal: "mark_resolved",
				note: "Clear daylight photo of completed repair.",
			},
		);
		const approveRes = await officerInScope.json<IssueUpdateTimelineItem>(
			`/moderation/updates/${req2.data.id}/review`,
			"POST",
			{
				decision: "approved",
				appliedStatus: "resolved",
				municipalNote: "Verified on site by Ward 1 Desk.",
			},
		);
		expect(approveRes.status).toBe(200);
		expect(approveRes.data.verificationStatus).toBe("approved");

		const afterApprove = await reporter.json<IssueDetail>(`/issues/${issueId}`, "GET");
		expect(afterApprove.data.status).toBe("resolved");
		expect(afterApprove.data.resolvedAt).not.toBeNull();

		// Officer direct status override (e.g. reopen to in_progress)
		const overrideOut = await officerOutOfScope.multipart(
			`/issues/${issueId}/status-override`,
			"POST",
			{ proposedStatus: "in_progress" },
		);
		expect(overrideOut.status).toBe(403);

		const overrideIn = await officerInScope.multipart<IssueDetail>(
			`/issues/${issueId}/status-override`,
			"POST",
			{
				proposedStatus: "acknowledged",
				municipalNote: "Re-opened for follow-up quality inspection.",
			},
		);
		expect(overrideIn.status).toBe(200);
		expect(overrideIn.data.status).toBe("acknowledged");
	});
});
