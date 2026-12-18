
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  out: "./.drizzle_townspark/sqlite",
  schema: "./database/tables/*.ts",
});
