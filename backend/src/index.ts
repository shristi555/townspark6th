// oxlint-disable typescript/no-unsafe-assignment
import { migrateAll } from "@database/migrate";
import { sortDirectionSchema } from "@database/search_filters/search_filter_builder";
import { cors } from "@elysia/cors";
import openapi from "@elysia/openapi";
import { Elysia } from "elysia";

import {
    auth,
    betterAuthOpenApiComponents,
    betterAuthParsedAuths,
} from "./auth/better-auth-config";
import { authModule } from "./auth/routes";
import { globalErrorHandler } from "./error_handler";
import { mainRoutesController } from "./exports";
import { validateS3Connection } from "./storage";
import { mediaRoutes } from "./storage/routes";

try {
	await migrateAll({
		dbUrl: process.env.DATABASE_URL,
	});
} catch (error) {
	console.error("Error during database migration:", error);
	process.exit(1); // Exit the process with an error code
}

try {
	await validateS3Connection();
} catch (error) {
	console.error("Error during S3 connection validation:", error);
	process.exit(1); // Exit the process with an error code
}

const PORT = process.env.PORT || 6969;

export const app = new Elysia()
	.use(
		openapi({
			openapiVersion: "3.0.3",
			documentation: {
				info: {
					title: "townspark nepal API",
					description: "Api spec for townspark nepal backend",
					version: "0.0.1",
				},
				components: betterAuthOpenApiComponents,
				paths: betterAuthParsedAuths,
			},
			path: "/openapi",
		}),
	)
	.use(
		cors({
			origin: "http://localhost:5913",
			methods: "*",
			credentials: true,
			allowedHeaders: `*`,
		}),
	)
	.model("SortDirection", sortDirectionSchema)
	.mount(auth.handler)
	.use(globalErrorHandler)
	.use(mediaRoutes)
	.use(authModule)
	.use(mainRoutesController)
	.listen(PORT);

console.log(`Server running on http://localhost:${PORT}`);

export type App = typeof app;
