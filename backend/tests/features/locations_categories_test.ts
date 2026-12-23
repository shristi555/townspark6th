import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import type {
	IssueCategory,
	IssueCategoryListResponse,
} from "@database/typebox_types/category_model";
import type {
	Municipality,
	MunicipalityListResponse,
	MunicipalityWithWards,
	ResolvedLocationResponse,
	Ward,
	WardDetail,
	WardListResponse,
} from "@database/typebox_types/location_model";

import { deleteUserByEmail } from "../utils/db_utils";
import { type TestActor, createTestActor, guestJson } from "../utils/get_actors";

describe("Locations & Categories API", () => {
	let admin: TestActor;
	let citizen: TestActor;
	let createdMunicipalityId: string;
	let createdWardId: string;
	let createdCategoryId: string;
	const slugSuffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
	const muniSlug = `test-muni-${slugSuffix}`;
	const catSlug = `test_cat_${slugSuffix}`;

	beforeAll(async () => {
		admin = await createTestActor("admin", "loccat");
		citizen = await createTestActor("citizen", "loccat");
	});

	afterAll(async () => {
		if (createdCategoryId) {
			await admin.json(`/categories/${createdCategoryId}`, "DELETE");
		}
		if (createdWardId) {
			await admin.json(`/wards/${createdWardId}`, "DELETE");
		}
		if (createdMunicipalityId) {
			await admin.json(`/municipalities/${createdMunicipalityId}`, "DELETE");
		}
		await deleteUserByEmail(admin.email);
		await deleteUserByEmail(citizen.email);
	});

	test("forbids citizen from creating municipality (403) and blocks guest (401)", async () => {
		const payload = {
			slug: muniSlug,
			name: "Test Metro City",
			shortName: "Test Metro",
			regionName: "Test Valley",
			centerLatitude: 27.67,
			centerLongitude: 85.31,
			totalWards: 12,
		};

		const guestRes = await guestJson("/municipalities", "POST", payload);
		expect(guestRes.status).toBe(401);

		const citizenRes = await citizen.json("/municipalities", "POST", payload);
		expect(citizenRes.status).toBe(403);
	});

	test("admin creates, queries, updates municipality with polygon and resolves GPS pin", async () => {
		const polygon = {
			type: "MultiPolygon" as const,
			coordinates: [
				[
					[
						[85.3, 27.66],
						[85.33, 27.66],
						[85.33, 27.69],
						[85.3, 27.69],
						[85.3, 27.66],
					],
				],
			],
		};

		const createRes = await admin.json<Municipality>("/municipalities", "POST", {
			slug: muniSlug,
			name: "Test Metro City",
			shortName: "Test Metro",
			regionName: "Kathmandu Valley",
			centerLatitude: 27.675,
			centerLongitude: 85.315,
			boundaryGeog: polygon,
			totalWards: 15,
		});
		expect(createRes.status).toBe(201);
		expect(createRes.data.slug).toBe(muniSlug);
		expect(createRes.data.centerLatitude).toBe(27.675);
		createdMunicipalityId = createRes.data.id;

		// Duplicate slug -> 409
		const dupRes = await admin.json("/municipalities", "POST", {
			slug: muniSlug,
			name: "Duplicate",
			shortName: "Dup",
			centerLatitude: 27.67,
			centerLongitude: 85.31,
			totalWards: 5,
		});
		expect(dupRes.status).toBe(409);

		// Create ward inside municipality
		const wardRes = await admin.json<Ward>("/wards", "POST", {
			municipalityId: createdMunicipalityId,
			wardNumber: 4,
			neighborhoodLabel: "Jawalakhel Test",
			officeDeskName: "Ward 4 Test Desk",
			centerLatitude: 27.674,
			centerLongitude: 85.314,
		});
		expect(wardRes.status).toBe(201);
		expect(wardRes.data.wardNumber).toBe(4);
		createdWardId = wardRes.data.id;

		// Get municipality by slug includes nested wards
		const bySlugRes = await guestJson<MunicipalityWithWards>(`/municipalities/${muniSlug}`);
		expect(bySlugRes.status).toBe(200);
		expect(bySlugRes.data.wards.length).toBe(1);
		expect(bySlugRes.data.wards[0]?.id).toBe(createdWardId);

		// Get ward detail includes parent municipality summary
		const wardDetailRes = await guestJson<WardDetail>(`/wards/${createdWardId}`);
		expect(wardDetailRes.status).toBe(200);
		expect(wardDetailRes.data.municipality.slug).toBe(muniSlug);

		// List municipalities & wards with filters
		const listMunis = await guestJson<MunicipalityListResponse>(
			`/municipalities?searchQuery=${muniSlug}&isActive=true`,
		);
		expect(listMunis.status).toBe(200);
		expect(listMunis.data.data.some((m) => m.id === createdMunicipalityId)).toBe(true);

		const listWards = await guestJson<WardListResponse>(
			`/wards?municipalityId=${createdMunicipalityId}&isActive=true`,
		);
		expect(listWards.status).toBe(200);
		expect(listWards.data.data.length).toBe(1);

		// Resolve GPS pin inside polygon -> returns municipality & nearest ward centroid
		const resolveRes = await guestJson<ResolvedLocationResponse>(
			"/locations/resolve?latitude=27.6742&longitude=85.3145",
		);
		expect(resolveRes.status).toBe(200);
		expect(resolveRes.data.municipality?.id).toBe(createdMunicipalityId);
		expect(resolveRes.data.ward?.id).toBe(createdWardId);
	});

	test("admin CRUD on issue categories and public lookup by slug", async () => {
		const createRes = await admin.json<IssueCategory>("/categories", "POST", {
			slug: catSlug,
			name: "Test Water Supply",
			shortName: "Water",
			iconName: "water_drop",
			displayOrder: 99,
		});
		expect(createRes.status).toBe(201);
		createdCategoryId = createRes.data.id;

		const getBySlug = await guestJson<IssueCategory>(`/categories/${catSlug}`);
		expect(getBySlug.status).toBe(200);
		expect(getBySlug.data.id).toBe(createdCategoryId);

		const patchRes = await admin.json<IssueCategory>(
			`/categories/${createdCategoryId}`,
			"PATCH",
			{
				name: "Updated Water Supply",
			},
		);
		expect(patchRes.status).toBe(200);
		expect(patchRes.data.name).toBe("Updated Water Supply");

		const listRes = await guestJson<IssueCategoryListResponse>(
			`/categories?searchQuery=${catSlug}&isActive=true`,
		);
		expect(listRes.status).toBe(200);
		expect(listRes.data.data.length).toBe(1);
	});
});
