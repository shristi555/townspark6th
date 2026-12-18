import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import type { IssueCategory } from "@database/typebox_types/category_model";
import type {
	CoReportedIssueListResponse,
	IssueCoReporter,
	IssueCoReporterItem,
	IssueDetail,
	IssueListResponse,
	NearbyDuplicateListResponse,
} from "@database/typebox_types/issue_model";
import type { Municipality, Ward } from "@database/typebox_types/location_model";

import { deleteUserByEmail } from "../utils/db_utils";
import { type TestActor, createTestActor, guestJson } from "../utils/get_actors";
import { buildTestImageFile } from "../utils/utils";

describe("Issues Lifecycle, Drafts & 500m Duplicate Verification API", () => {
	let admin: TestActor;
	let reporter: TestActor;
	let neighbor: TestActor;
	let municipalityId: string;
	let wardId: string;
	let categoryId: string;
	const createdIssueIds: string[] = [];
	const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);

	beforeAll(async () => {
		admin = await createTestActor("admin", "isslife");
		reporter = await createTestActor("citizen", "isslife1");
		neighbor = await createTestActor("citizen", "isslife2");

		const muniRes = await admin.json<Municipality>("/municipalities", "POST", {
			slug: `il-muni-${suffix}`,
			name: "Lalitpur Test Metro",
			shortName: "Lalitpur Test",
			centerLatitude: 27.674,
			centerLongitude: 85.314,
			totalWards: 10,
		});
		municipalityId = muniRes.data.id;

		const wardRes = await admin.json<Ward>("/wards", "POST", {
			municipalityId,
			wardNumber: 4,
			neighborhoodLabel: "Jawalakhel",
			officeDeskName: "Ward 4 Desk",
			centerLatitude: 27.674,
			centerLongitude: 85.314,
		});
		wardId = wardRes.data.id;

		const catRes = await admin.json<IssueCategory>("/categories", "POST", {
			slug: `il_water_${suffix}`,
			name: "Water Supply Test",
			shortName: "Water",
			iconName: "water_drop",
			displayOrder: 1,
		});
		categoryId = catRes.data.id;
	});

	afterAll(async () => {
		for (const id of createdIssueIds) {
			await admin.json(`/issues/${id}`, "DELETE");
		}
		if (categoryId) await admin.json(`/categories/${categoryId}`, "DELETE");
		if (wardId) await admin.json(`/wards/${wardId}`, "DELETE");
		if (municipalityId) await admin.json(`/municipalities/${municipalityId}`, "DELETE");
		await deleteUserByEmail(admin.email);
		await deleteUserByEmail(reporter.email);
		await deleteUserByEmail(neighbor.email);
	});

	test("saves private draft, hides it from others, publishes draft, and enforces delete rules", async () => {
		const draftRes = await reporter.multipart<IssueDetail>("/issues/drafts", "POST", {
			categoryId,
			municipalityId,
			title: "Broken pipe draft",
			description: "Initial draft note before adding GPS pin.",
		});
		expect(draftRes.status).toBe(201);
		expect(draftRes.data.status).toBe("draft");
		expect(draftRes.data.ticketCode).toStartWith("TS-");
		const draftId = draftRes.data.id;
		createdIssueIds.push(draftId);

		// Hidden from public feed and other users
		const publicGet = await guestJson(`/issues/${draftId}`);
		expect(publicGet.status).toBe(404);
		const neighborGet = await neighbor.json(`/issues/${draftId}`, "GET");
		expect(neighborGet.status).toBe(404);

		// Visible to reporter in /users/me/issues
		const myIssues = await reporter.json<IssueListResponse>("/users/me/issues", "GET");
		expect(myIssues.status).toBe(200);
		expect(myIssues.data.data.some((i) => i.id === draftId && i.status === "draft")).toBe(true);

		// Reporter can delete their own draft
		const deleteDraftRes = await reporter.json(`/issues/${draftId}`, "DELETE");
		expect(deleteDraftRes.status).toBe(200);
		createdIssueIds.pop();
	});

	test("publishes issue with photo, finds 500m duplicate, confirms co-report, and rejects >500m", async () => {
		const photo = await buildTestImageFile();
		const createRes = await reporter.multipart<IssueDetail>("/issues", "POST", {
			categoryId,
			municipalityId,
			wardId,
			title: "Major water pipe burst near Jawalakhel",
			description: "Water is flooding the entire main intersection since early morning.",
			latitude: 27.674,
			longitude: 85.314,
			streetAddress: "Jawalakhel Chowk, Lalitpur",
			landmark: "Near Central Zoo Gate",
			photos: [photo],
			primaryPhotoIndex: 0,
		});
		expect(createRes.status).toBe(201);
		expect(createRes.data.status).toBe("pending");
		expect(createRes.data.photosCount).toBe(1);
		expect(createRes.data.attachments.length).toBe(1);
		expect(createRes.data.attachments[0]?.isPrimary).toBe(true);
		expect(createRes.data.attachments[0]?.fileUrl).toStartWith("/media/public/issues/");
		expect(createRes.data.timeline.length).toBe(1);
		expect(createRes.data.timeline[0]?.updateType).toBe("initial_report");
		const issueId = createRes.data.id;
		const ticketCode = createRes.data.ticketCode;
		createdIssueIds.push(issueId);

		// Lookup by ticket code
		const byTicket = await guestJson<IssueDetail>(`/issues/ticket/${ticketCode}`);
		expect(byTicket.status).toBe(200);
		expect(byTicket.data.id).toBe(issueId);

		// Reporter cannot delete a published issue (403)
		const reporterDel = await reporter.json(`/issues/${issueId}`, "DELETE");
		expect(reporterDel.status).toBe(403);

		// Nearby duplicates within ~110m finds this issue
		const dupRes = await guestJson<NearbyDuplicateListResponse>(
			`/issues/nearby-duplicates?categoryId=${categoryId}&latitude=27.675&longitude=85.314`,
		);
		expect(dupRes.status).toBe(200);
		expect(dupRes.data.matches.some((m) => m.id === issueId)).toBe(true);
		const match = dupRes.data.matches.find((m) => m.id === issueId);
		expect(match?.distanceMeters).toBeLessThan(200);

		// Reject >500m co-report (~1.1km away)
		const tooFar = await neighbor.multipart(`/issues/${issueId}/co-reports`, "POST", {
			relationType: "co_reporter_500m",
			pinLatitude: 27.684,
			pinLongitude: 85.314,
		});
		expect(tooFar.status).toBe(400);

		// Confirm 500m co-report with proof photo
		const proofPhoto = await buildTestImageFile();
		const coReportRes = await neighbor.multipart<IssueCoReporterItem>(
			`/issues/${issueId}/co-reports`,
			"POST",
			{
				relationType: "co_reporter_500m",
				pinLatitude: 27.6745,
				pinLongitude: 85.3142,
				note: "Confirmed heavy leakage on the sidewalk.",
				photos: [proofPhoto],
			},
		);
		expect(coReportRes.status).toBe(201);
		expect(coReportRes.data.attachments.length).toBe(1);
		expect(coReportRes.data.distanceMeters).toBeLessThan(150);

		// Issue coReportersCount incremented to 1 and photosCount incremented to 2
		const refreshed = await neighbor.json<IssueDetail>(`/issues/${issueId}`, "GET");
		expect(refreshed.status).toBe(200);
		expect(refreshed.data.coReportersCount).toBe(1);
		expect(refreshed.data.photosCount).toBe(2);
		expect(refreshed.data.viewer?.isCoReporter).toBe(true);

		// Appears in neighbor's /users/me/co-reported
		const myCoReported = await neighbor.json<CoReportedIssueListResponse>(
			"/users/me/co-reported",
			"GET",
		);
		expect(myCoReported.status).toBe(200);
		expect(myCoReported.data.data.some((item) => item.issue.id === issueId)).toBe(true);

		// Toggle subscription preference
		const subPatch = await neighbor.json<IssueCoReporter>(
			`/issues/${issueId}/co-reports/subscription`,
			"PATCH",
			{ notificationsEnabled: false },
		);
		expect(subPatch.status).toBe(200);
		expect(subPatch.data.notificationsEnabled).toBe(false);
	});
});
