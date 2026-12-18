import { db } from "@database/db";
import { migrateAll } from "@database/migrate";
import { issueCategories, municipalities, wards } from "@database/tables";
import { eq } from "drizzle-orm";

const SEED_CATEGORIES = [
	{
		slug: "roads_potholes",
		name: "Roads & Potholes",
		shortName: "Roads",
		iconName: "traffic",
		displayOrder: 1,
	},
	{
		slug: "waste_sanitation",
		name: "Waste & Sanitation",
		shortName: "Waste",
		iconName: "delete",
		displayOrder: 2,
	},
	{
		slug: "water_supply",
		name: "Water Supply & Leakage",
		shortName: "Water",
		iconName: "water_drop",
		displayOrder: 3,
	},
	{
		slug: "streetlights_power",
		name: "Streetlights & Power",
		shortName: "Lights",
		iconName: "lightbulb",
		displayOrder: 4,
	},
	{
		slug: "drainage_waterlogging",
		name: "Drainage & Waterlogging",
		shortName: "Drainage",
		iconName: "waves",
		displayOrder: 5,
	},
	{
		slug: "public_safety",
		name: "Public Safety & Hazards",
		shortName: "Safety",
		iconName: "shield",
		displayOrder: 6,
	},
	{
		slug: "parks_civic_spaces",
		name: "Parks & Civic Spaces",
		shortName: "Parks",
		iconName: "park",
		displayOrder: 7,
	},
	{
		slug: "other_municipal",
		name: "Other Municipal Issue",
		shortName: "Other",
		iconName: "more_horiz",
		displayOrder: 8,
	},
] as const;

const SEED_MUNICIPALITIES = [
	{
		slug: "lalitpur",
		name: "Lalitpur Metropolitan City",
		shortName: "Lalitpur Metro",
		regionName: "Kathmandu Valley",
		countryCode: "NP",
		centerLatitude: "27.664400",
		centerLongitude: "85.318800",
		totalWards: 29,
		wards: [
			{
				wardNumber: 1,
				neighborhoodLabel: "Kupondole & Sanepa",
				officeDeskName: "Ward 1 Civic Desk",
				centerLatitude: "27.686500",
				centerLongitude: "85.315000",
			},
			{
				wardNumber: 3,
				neighborhoodLabel: "Pulchowk & Jhamsikhel",
				officeDeskName: "Ward 3 Infrastructure Desk",
				centerLatitude: "27.678800",
				centerLongitude: "85.313000",
			},
			{
				wardNumber: 4,
				neighborhoodLabel: "Jawalakhel",
				officeDeskName: "Ward 4 Infrastructure Desk",
				centerLatitude: "27.673600",
				centerLongitude: "85.314200",
			},
			{
				wardNumber: 5,
				neighborhoodLabel: "Lagankhel & Manbhawan",
				officeDeskName: "Ward 5 Municipal Desk",
				centerLatitude: "27.667200",
				centerLongitude: "85.322800",
			},
			{
				wardNumber: 10,
				neighborhoodLabel: "Kupondole Height & Chakupat",
				officeDeskName: "Ward 10 Civic Desk",
				centerLatitude: "27.683000",
				centerLongitude: "85.321500",
			},
		],
	},
	{
		slug: "kathmandu",
		name: "Kathmandu Metropolitan City",
		shortName: "Kathmandu Metro",
		regionName: "Kathmandu Valley",
		countryCode: "NP",
		centerLatitude: "27.717200",
		centerLongitude: "85.324000",
		totalWards: 32,
		wards: [
			{
				wardNumber: 1,
				neighborhoodLabel: "Naxal & Durbar Marg",
				officeDeskName: "Ward 1 Civic Desk",
				centerLatitude: "27.712400",
				centerLongitude: "85.322000",
			},
			{
				wardNumber: 10,
				neighborhoodLabel: "New Baneshwor & Buddhanagar",
				officeDeskName: "Ward 10 Infrastructure Desk",
				centerLatitude: "27.691500",
				centerLongitude: "85.336000",
			},
			{
				wardNumber: 11,
				neighborhoodLabel: "Tripureshwor & Thapathali",
				officeDeskName: "Ward 11 Infrastructure Desk",
				centerLatitude: "27.693900",
				centerLongitude: "85.317500",
			},
			{
				wardNumber: 31,
				neighborhoodLabel: "Shantinagar & Minbhawan",
				officeDeskName: "Ward 31 Civic Desk",
				centerLatitude: "27.688000",
				centerLongitude: "85.344000",
			},
		],
	},
	{
		slug: "bhaktapur",
		name: "Bhaktapur Municipality",
		shortName: "Bhaktapur",
		regionName: "Kathmandu Valley",
		countryCode: "NP",
		centerLatitude: "27.671000",
		centerLongitude: "85.429800",
		totalWards: 10,
		wards: [
			{
				wardNumber: 1,
				neighborhoodLabel: "Sallaghari & Dudhpati",
				officeDeskName: "Ward 1 Civic Desk",
				centerLatitude: "27.672500",
				centerLongitude: "85.417000",
			},
			{
				wardNumber: 3,
				neighborhoodLabel: "Durbar Square & Taumadhi",
				officeDeskName: "Ward 3 Heritage & Infrastructure Desk",
				centerLatitude: "27.672100",
				centerLongitude: "85.428300",
			},
		],
	},
	{
		slug: "kirtipur",
		name: "Kirtipur Municipality",
		shortName: "Kirtipur",
		regionName: "Kathmandu Valley",
		countryCode: "NP",
		centerLatitude: "27.678900",
		centerLongitude: "85.277500",
		totalWards: 10,
		wards: [
			{
				wardNumber: 1,
				neighborhoodLabel: "Baghbhairab & Devdhoka",
				officeDeskName: "Ward 1 Civic Desk",
				centerLatitude: "27.679500",
				centerLongitude: "85.276800",
			},
			{
				wardNumber: 10,
				neighborhoodLabel: "Naya Bazar & TU Gate",
				officeDeskName: "Ward 10 Infrastructure Desk",
				centerLatitude: "27.681200",
				centerLongitude: "85.286400",
			},
		],
	},
] as const;

export async function seedReferenceData(): Promise<void> {
	for (const category of SEED_CATEGORIES) {
		await db
			.insert(issueCategories)
			.values({
				slug: category.slug,
				name: category.name,
				shortName: category.shortName,
				iconName: category.iconName,
				displayOrder: category.displayOrder,
				isActive: true,
			})
			.onConflictDoNothing();
	}

	for (const muniData of SEED_MUNICIPALITIES) {
		await db
			.insert(municipalities)
			.values({
				slug: muniData.slug,
				name: muniData.name,
				shortName: muniData.shortName,
				regionName: muniData.regionName,
				countryCode: muniData.countryCode,
				centerLatitude: muniData.centerLatitude,
				centerLongitude: muniData.centerLongitude,
				totalWards: muniData.totalWards,
				isActive: true,
			})
			.onConflictDoNothing();

		const [muni] = await db
			.select({ id: municipalities.id })
			.from(municipalities)
			.where(eq(municipalities.slug, muniData.slug))
			.limit(1);

		if (!muni) continue;

		for (const wardData of muniData.wards) {
			await db
				.insert(wards)
				.values({
					municipalityId: muni.id,
					wardNumber: wardData.wardNumber,
					neighborhoodLabel: wardData.neighborhoodLabel,
					officeDeskName: wardData.officeDeskName,
					centerLatitude: wardData.centerLatitude,
					centerLongitude: wardData.centerLongitude,
					isActive: true,
				})
				.onConflictDoNothing();
		}
	}
}

if (import.meta.main) {
	await migrateAll({ dbUrl: process.env.DATABASE_URL });
	await seedReferenceData();
	console.log("✓ Townspark reference data seeded successfully.");
}
