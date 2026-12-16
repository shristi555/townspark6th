import { defineConfig } from "drizzle-kit";

export default defineConfig({
	dialect: "postgresql",
	out: "./.drizzle_townspark/pg",
	schema: "./database/tables/*.ts",
});
