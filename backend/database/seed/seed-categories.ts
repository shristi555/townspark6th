import { issueCategories, type IssueCategoryDbInsert } from "@database/tables";
import { db } from "@orm/client";

async function main() {
	const categories = [
		"Road",
		"Waste",
		"Water & Drainage",
		"StreetLight",
		"Traffic Signal",
		"Park & Green Space",
		"Building & Facility",
	];

	const data: IssueCategoryDbInsert[] = categories.map((cat) => ({
		name: cat,
	}));

	await db.insert(issueCategories).values(data);
}

await main();
