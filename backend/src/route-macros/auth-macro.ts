import {
	adminApplicationReviewResponseSchema,
	adminApplicationReviewSchema,
	adminDeleteParamsSchema,
	adminDeleteRequestSchema,
	deleteResponseSchema,
	toggleLikeResponseSchema,
} from "@database/typebox_types/utility_types";
import { Elysia } from "elysia";

import {
	type AdminUser,
	type AuthUser,
	type OfficerOrAdminUser,
	type OfficialStaffUser,
	OptionalUser,
} from "@/auth/user_class";

import { authService } from "../auth/service";

async function getRequestUser(request: Request): Promise<OptionalUser> {
	const session = await authService.getSession(request.headers);
	return new OptionalUser(session);
}

async function requireAuthUser(request: Request): Promise<AuthUser> {
	const sessionRes: OptionalUser = await getRequestUser(request);

	sessionRes.requireLoggedIn({
		cause: "Tried to access a protected route without being logged in",
		operation: "requireAuthSession",
		meta: {
			blockedRoute: getRouteLabel(request),
			requirement: "Authenticated User",
		},
	});

	return sessionRes;
}

async function requireAdminUser(request: Request): Promise<AdminUser> {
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

	return sessionRes;
}

async function requireOfficerOrAdminUser(request: Request): Promise<OfficerOrAdminUser> {
	const sessionRes: AuthUser = await requireAuthUser(request);

	sessionRes.ensureOfficerOrAdmin({
		cause:
			"Tried to access an officer/admin route without sufficient privileges, role was " +
			sessionRes.user.role,
		operation: "officerOrAdminProtection",
		user: sessionRes.errorContext,
		meta: {
			blockedRoute: getRouteLabel(request),
			requiredRole: "municipal_officer | admin",
			actualRole: sessionRes.user.role ?? "none",
		},
	});

	return sessionRes;
}

async function requireOfficialStaffUser(request: Request): Promise<OfficialStaffUser> {
	const sessionRes: AuthUser = await requireAuthUser(request);

	sessionRes.ensureOfficialStaff({
		cause:
			"Tried to access an official staff route without sufficient privileges, role was " +
			sessionRes.user.role,
		operation: "officialStaffProtection",
		user: sessionRes.errorContext,
		meta: {
			blockedRoute: getRouteLabel(request),
			requiredRole: "social_worker | municipal_officer | admin",
			actualRole: sessionRes.user.role ?? "none",
		},
	});

	return sessionRes;
}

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

export const onlyLoggedProtection = authPlugin;

export const optionalAuthPlugin = new Elysia({
	name: "optional-auth-plugin",
}).derive({ as: "scoped" }, async ({ request }) => {
	const auth = await getRequestUser(request);

	return {
		user: auth,
		session: auth.session,
	};
});

export const adminOnlyProtection = new Elysia({
	name: "admin-only-protection",
})
	.derive({ as: "scoped" }, async ({ request }) => {
		const auth = await requireAdminUser(request);

		return {
			user: auth,
			session: auth.session,
		};
	})
	.model("adminDeleteRequest", adminDeleteRequestSchema)
	.model("adminDeleteParams", adminDeleteParamsSchema)
	.model("deleteResponse", deleteResponseSchema)
	.model("adminApplicationReview", adminApplicationReviewSchema)
	.model("adminApplicationReviewResponse", adminApplicationReviewResponseSchema)
	.model("toggleLikeResponse", toggleLikeResponseSchema);

export const officerOrAdminProtection = new Elysia({
	name: "officer-or-admin-protection",
})
	.derive({ as: "scoped" }, async ({ request }) => {
		const auth = await requireOfficerOrAdminUser(request);

		return {
			user: auth,
			session: auth.session,
		};
	})
	.model("deleteResponse", deleteResponseSchema);

export const officialStaffProtection = new Elysia({
	name: "official-staff-protection",
})
	.derive({ as: "scoped" }, async ({ request }) => {
		const auth = await requireOfficialStaffUser(request);

		return {
			user: auth,
			session: auth.session,
		};
	})
	.model("deleteResponse", deleteResponseSchema);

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
