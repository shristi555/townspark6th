import cors from "@elysia/cors";
import openapi from "@elysia/openapi";
import { Elysia } from "elysia";

import { auth, trustedOrigins } from "./auth/better-auth-config";
import { authModule } from "./auth/routes";
import { adminRoutes } from "./features/admin/routes";
import { IssueCategorysRoutes } from "./features/categories/routes";
import { issueCommentsRoutes } from "./features/comments/routes";
import { issueRoutes } from "./features/issues/routes";
import { municipalityRoutes } from "./features/municipality/routes";
import { profileRoutes } from "./features/profile/routes";
import { validateS3Connection } from "./storage";
import { mediaRoutes } from "./storage/routes";

if (process.env.SKIP_S3_CHECK !== "true") {
	await validateS3Connection();
}

// Use TypeBox's Value.Clean instead of exact-mirror (exact-mirror@0.2.9 miscompiles
// Array(Ref(...)) nested optional cleanup into invalid property access on the array).
export const app = new Elysia({
	normalize: "typebox",
})
	.use(
		cors({
			origin: trustedOrigins,
			credentials: true,
			allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
			methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
		}),
	)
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
	.use(municipalityRoutes)
	.use(issueCommentsRoutes)
	.use(IssueCategorysRoutes)
	.use(issueRoutes)
	.use(profileRoutes)
	.use(adminRoutes);

if (import.meta.main) {
	const port = process.env.PORT ?? 6969;
	app.listen(port);
	console.log(`Server running on http://localhost:${port}`);
}

export type App = typeof app;
