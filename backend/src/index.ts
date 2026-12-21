import openapi from "@elysia/openapi";
import { Elysia } from "elysia";

import { auth } from "./auth/better-auth-config";
import { authModule } from "./auth/routes";
import { issueRoutes } from "./features/routes";
import { validateS3Connection } from "./storage";
import { mediaRoutes } from "./storage/routes";

if (process.env.SKIP_S3_CHECK !== "true") {
	await validateS3Connection();
}

export const app = new Elysia()
	.use(
		openapi({
			openapiVersion: "3.0.3",
			documentation: {
				info: {
					title: "Townspark API",
					description: "Api spec for Townspark backend",
					version: "1.0.0",
				},
			},
			path: "/openapi",
		}),
	)
	.use(mediaRoutes)
	.use(authModule)
	.mount(auth.handler)
	.use(issueRoutes);

if (import.meta.main) {
	app.listen(3000);
	console.log("Server running on http://localhost:3000");
}

export type App = typeof app;
