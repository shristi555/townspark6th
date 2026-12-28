import path from "node:path";

import { defineConfig } from "drizzle-kit";

export default defineConfig({
	dialect: "sqlite",
	out: "././.drizzle_townspark//sqlite",
	schema: path.resolve(import.meta.dir, "./database/tables"),
});
