import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import type { Municipality, Ward } from "@database/typebox_types/location_model";
import type {
	AdminUserListResponse,
	FullUserProfile,
	OfficerJurisdictionDetail,
	OfficerJurisdictionListResponse,
} from "@database/typebox_types/user_model";

import { deleteUserByEmail } from "../utils/db_utils";
import { type TestActor, createTestActor } from "../utils/get_actors";

describe("Users, Profiles & Officer Jurisdictions API", () => {
	let admin: TestActor;
	let citizen: TestActor;
	let municipalityId: string;
	let wardId: string;
	let jurisdictionId: string;
	const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);

	beforeAll(async () => {
		admin = await createTestActor("admin", "userjur");
		citizen = await createTestActor("citizen", "userjur");

		const muniRes = await admin.json<Municipality>("/municipalities", "POST", {
			slug: `uj-muni-${suffix}`,
			name: "UJ Metro",
			shortName: "UJ",
			centerLatitude: 27.67,
			centerLongitude: 85.32,
			totalWards: 10,
		});
		municipalityId = muniRes.data.id;

		const wardRes = await admin.json<Ward>("/wards", "POST", {
			municipalityId,
			wardNumber: 3,
			neighborhoodLabel: "Pulchowk UJ",
			officeDeskName: "Ward 3 UJ Desk",
		});
		wardId = wardRes.data.id;
	});

	afterAll(async () => {
		if (jurisdictionId) {
			await admin.json(`/jurisdictions/${jurisdictionId}`, "DELETE");
		}
		if (wardId) {
			await admin.json(`/wards/${wardId}`, "DELETE");
		}
		if (municipalityId) {
			await admin.json(`/municipalities/${municipalityId}`, "DELETE");
		}
		await deleteUserByEmail(admin.email);
		await deleteUserByEmail(citizen.email);
	});

	test("authenticated citizen fetches and updates their civic profile", async () => {
		const meRes = await citizen.json<FullUserProfile>("/users/me", "GET");
		expect(meRes.status).toBe(200);
		expect(meRes.data.id).toBe(citizen.userId);
		expect(meRes.data.role).toBe("citizen");
		expect(meRes.data.profile).not.toBeNull();

		const phone = `+97798${Math.floor(10000000 + Math.random() * 89999999)}`;
		const patchRes = await citizen.json<FullUserProfile>("/users/me/profile", "PATCH", {
			phoneE164: phone,
			homeMunicipalityId: municipalityId,
			homeWardId: wardId,
			themePreference: "dark",
		});
		expect(patchRes.status).toBe(200);
		expect(patchRes.data.profile?.phoneE164).toBe(phone);
		expect(patchRes.data.profile?.themePreference).toBe("dark");
		expect(patchRes.data.homeMunicipality?.id).toBe(municipalityId);
		expect(patchRes.data.homeWard?.id).toBe(wardId);
	});

	test("admin promotes citizen to municipal_officer and assigns jurisdiction", async () => {
		// Citizen cannot assign jurisdictions or list users
		const forbiddenUsers = await citizen.json("/users", "GET");
		expect(forbiddenUsers.status).toBe(403);

		// Cannot assign jurisdiction while user is still citizen
		const badAssign = await admin.json("/jurisdictions", "POST", {
			userId: citizen.userId,
			municipalityId,
			wardId,
		});
		expect(badAssign.status).toBe(400);

		// Admin promotes citizen -> municipal_officer
		const promoteRes = await admin.json<FullUserProfile>(
			`/users/${citizen.userId}/admin`,
			"PATCH",
			{
				role: "municipal_officer",
				officialTitle: "Ward 3 Infrastructure Officer",
				isActive: true,
			},
		);
		expect(promoteRes.status).toBe(200);
		expect(promoteRes.data.role).toBe("municipal_officer");
		expect(promoteRes.data.profile?.officialTitle).toBe("Ward 3 Infrastructure Officer");

		// Admin lists users filtered by role
		const listRes = await admin.json<AdminUserListResponse>(
			`/users?role=municipal_officer&searchQuery=${encodeURIComponent(citizen.email)}`,
			"GET",
		);
		expect(listRes.status).toBe(200);
		expect(listRes.data.data.some((u) => u.id === citizen.userId)).toBe(true);

		// Admin assigns jurisdiction
		const createJur = await admin.json<OfficerJurisdictionDetail>("/jurisdictions", "POST", {
			userId: citizen.userId,
			municipalityId,
			wardId,
			departmentLabel: "Ward 3 Infrastructure Desk",
			canDirectOverride: true,
		});
		expect(createJur.status).toBe(201);
		expect(createJur.data.ward?.id).toBe(wardId);
		jurisdictionId = createJur.data.id;

		// Duplicate identical scope -> 409
		const dupJur = await admin.json("/jurisdictions", "POST", {
			userId: citizen.userId,
			municipalityId,
			wardId,
		});
		expect(dupJur.status).toBe(409);

		// Promoted officer can fetch /jurisdictions/me
		const myJur = await citizen.json<OfficerJurisdictionListResponse>(
			"/jurisdictions/me",
			"GET",
		);
		expect(myJur.status).toBe(200);
		expect(myJur.data.data.length).toBe(1);
		expect(myJur.data.data[0]?.id).toBe(jurisdictionId);
	});
});
