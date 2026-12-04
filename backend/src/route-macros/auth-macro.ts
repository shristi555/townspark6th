import {
	adminApplicationReviewResponseSchema,
	adminApplicationReviewSchema,
	adminDeleteParamsSchema,
	adminDeleteRequestSchema,
	deleteResponseSchema,
	toggleLikeResponseSchema,
} from "@database/typebox_types/utility_types";
import { Elysia } from "elysia";

import { type AdminUser, type AuthUser, type GuideUser, OptionalUser } from "@/auth/user_class";

import { authService } from "../auth/service";

async function getRequestUser(request: Request): Promise<OptionalUser> {
	const session = await authService.getSession(request.headers);
	return new OptionalUser(session);
}

async function requireAuthUser(request: Request): Promise<AuthUser> {
	// Explicit ": OptionalUser" annotation is required by TS2775 for `asserts this`
	const sessionRes: OptionalUser = await getRequestUser(request);

	// Assertion mutates the type of `sessionRes` in-place to `AuthUser`
	sessionRes.requireLoggedIn({
		cause: "Tried to access a protected route without being logged in",
		operation: "requireAuthSession",
		meta: {
			blockedRoute: getRouteLabel(request),
			requirement: "Authenticated User",
		},
	});

	// `sessionRes` is now strictly typed as `AuthUser`
	return sessionRes;
}

async function requireAdminUser(request: Request): Promise<AdminUser> {
	// Explicit ": AuthUser" annotation required by TS2775
	const sessionRes: AuthUser = await requireAuthUser(request);

	sessionRes.ensureAdmin({
		cause:
			"Tried to access an admin-only route without having admin privileges, role was just " +
			sessionRes.user.role,
		operation: "adminOnlyProtection",
		user: sessionRes.errorContext,
		meta: {
			blockedRoute: getRouteLabel(request),
			requiredRole: "admin",
			actualRole: sessionRes.user.role ?? "none",
		},
	});

	// `sessionRes` is now strictly narrowed to `AdminAuthUser`
	return sessionRes;
}

async function requireGuideUser(request: Request): Promise<GuideUser> {
	// Explicit ": AuthUser" annotation required by TS2775
	const sessionRes: AuthUser = await requireAuthUser(request);

	sessionRes.ensureGuideUser({
		cause:
			"Tried to access a guide-only route without having guide privileges, role was just " +
			sessionRes.user.role,
		operation: "guideOnlyProtection",
		user: sessionRes.errorContext,
		meta: {
			blockedRoute: getRouteLabel(request),
			requirement: "Guide User",
		},
	});

	// `sessionRes` is now strictly narrowed to `GuideAuthUser`
	return sessionRes;
}

/**
 * Fast helper to extract "METHOD /path" without allocating a full URL object
 */
function getRouteLabel(request: Request): string {
	const rawUrl = request.url;
	const pathStart = rawUrl.indexOf("/", rawUrl.indexOf("://") + 3);
	const queryStart = rawUrl.indexOf("?", pathStart);
	const path =
		pathStart === -1
			? rawUrl
			: queryStart === -1
				? rawUrl.slice(pathStart)
				: rawUrl.slice(pathStart, queryStart);

	return `${request.method} ${path}`;
}

/**
 * `.use(authPlugin)` or `.use(onlyLoggedProtection)`
 * Blocks unauthenticated requests and injects strictly-typed `user`, `session`, and `auth` (AuthUser) into context.
 */
export const authPlugin = new Elysia({ name: "auth-plugin" })
	.derive({ as: "scoped" }, async ({ request }) => {
		const auth = await requireAuthUser(request);

		return {
			user: auth,
			session: auth.session,
		};
	})
	.model("deleteResponse", deleteResponseSchema)
	.model("toggleLikeResponse", toggleLikeResponseSchema);

// Alias so existing imports of `onlyLoggedProtection` work identically
export const onlyLoggedProtection = authPlugin;

/**
 * `.use(optionalAuthPlugin)`
 * Never blocks. Injects `auth: OptionalUser`, `user?: BetterAuthUserType`, `session?: BetterAuthSessionType`.
 */
export const optionalAuthPlugin = new Elysia({
	name: "optional-auth-plugin",
}).derive({ as: "scoped" }, async ({ request }) => {
	const auth = await getRequestUser(request);

	return {
		user: auth,
		session: auth.session,
	};
});

/**
 * `.use(adminOnlyProtection)`
 * Blocks unauthenticated users and non-admins.
 * Injects narrowed `user` (with `role: AdminUserRole`), `session`, and `auth: AdminAuthUser` into context.
 */
export const adminOnlyProtection = new Elysia({
	name: "admin-only-protection",
})
	.derive({ as: "scoped" }, async ({ request }) => {
		const auth = await requireAdminUser(request);

		return {
			user: auth, // Typed as BetterAuthUserType & { role: "admin" }
			session: auth.session,
		};
	})
	.model("adminDeleteRequest", adminDeleteRequestSchema)
	.model("adminDeleteParams", adminDeleteParamsSchema)
	.model("deleteResponse", deleteResponseSchema)
	.model("adminApplicationReview", adminApplicationReviewSchema)
	.model("adminApplicationReviewResponse", adminApplicationReviewResponseSchema)
	.model("toggleLikeResponse", toggleLikeResponseSchema);

export const guideOnlyProtection = new Elysia({
	name: "guide-only-protection",
}).derive({ as: "scoped" }, async ({ request }) => {
	const auth = await requireGuideUser(request);

	return {
		auth,
		user: auth.user, // Typed as BetterAuthUserType & { isGuide: true }
		session: auth.session,
	};
});

/**
 * `.use(onlyNotLoggedProtection)`
 * Blocks already logged-in users (400). Ideal for `/login` and `/register`.
 */
export const onlyNotLoggedProtection = new Elysia({
	name: "only-not-logged-protection",
}).onBeforeHandle({ as: "scoped" }, async ({ request }) => {
	const sessionRes: OptionalUser = await getRequestUser(request);

	sessionRes.requireLoggedOut({
		cause: "Tried to access a route that requires being logged out",
		operation: "onlyNotLoggedProtection",
		user: sessionRes.errorContext,
		meta: {
			blockedRoute: getRouteLabel(request),
			requirement: "Guest Only (Unauthenticated)",
		},
	});
});
