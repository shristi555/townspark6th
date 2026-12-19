import * as appSchema from "@database/tables";
import { authTables } from "@database/tables";
import {
	sendEmailVerificationEmail,
	sendNewLoginEmail,
	sendResetPasswordEmail,
	sendWelcomeEmail,
} from "@email/index";
import { db } from "@orm/client";
import type { Account } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth/minimal";
import { createAccessControl } from "better-auth/plugins/access";
import { type Path, openAPI } from "better-auth/plugins/open-api";

import type { PossibleAuthRole } from "./user_class";

function logAuthEvent(event: string, id: string) {
	console.info(`[AuthEvent:${event}] ID=${id}`);
}

export const isProd = process.env.NODE_ENV === "production";
const cookieDomain = process.env.BETTER_AUTH_COOKIE_DOMAIN;
const crossSubDomainCookiesEnabled = Boolean(cookieDomain);
const secureCookies = isProd || process.env.BETTER_AUTH_URL?.startsWith("https://") === true;

console.info(
	`[AuthConfig] cookies: secure=${secureCookies}, crossSubdomain=${crossSubDomainCookiesEnabled}, domain=${cookieDomain ?? "unset"}`,
);

(() => {
	const checks: [string, string, boolean?][] = [
		["BETTER_AUTH_SECRET", "Auth session encryption will fail"],
		["GOOGLE_CLIENT_ID", "Google sign-in will be disabled"],
		["GOOGLE_CLIENT_SECRET", "Google sign-in will be disabled"],
		["FRONTEND_URL", "CORS requests from frontend will fail"],
		["BACKEND_URL", "OAuth callbacks & base URL resolution may fail"],
		["TRUSTED_ORIGINS", "Additional cross-domain requests will be blocked"],
		["BETTER_AUTH_COOKIE_DOMAIN", "Cross-subdomain sessions won't work in prod", isProd],
		["AUTH_ADMIN_EMAIL", "Admin will not be auto created if logged in"],
	];
	const missing: Record<string, { SideEffect: string }> = {};
	for (const [key, effect, cond = true] of checks) {
		if (cond && !process.env[key]) missing[key] = { SideEffect: effect };
	}
	if (Object.keys(missing).length) console.table(missing);
})();

export const trustedOrigins = [
	process.env.FRONTEND_URL,
	process.env.BACKEND_URL,
	...(process.env.TRUSTED_ORIGINS?.split(",") ?? []),
].filter((x): x is string => Boolean(x));

export const adminEmails = process.env.AUTH_ADMIN_EMAIL?.split(",") ?? [];

const ac = createAccessControl({});

const defaultRoleAc = ac.newRole({});

export const betterAuthRoles = {
	user: defaultRoleAc,
	admin: defaultRoleAc,
	moderator: defaultRoleAc,
	superadmin: defaultRoleAc,
};

export const auth = betterAuth({
	database: drizzleAdapter(db, {
		provider: "pg",
		schema: { ...authTables, ...appSchema },
	}),
	advanced: {
		crossSubDomainCookies: {
			enabled: crossSubDomainCookiesEnabled,
			domain: cookieDomain,
		},
		defaultCookieAttributes: {
			sameSite: secureCookies ? "none" : "lax",
			secure: secureCookies,
			httpOnly: true,
		},
	},
	account: {
		accountLinking: { enabled: true, trustedProviders: ["google"] },
	},
	plugins: [openAPI()],
	basePath: "/api/auth",
	baseUrl: process.env.BETTER_AUTH_URL,
	user: {
		additionalFields: {
			role: {
				type: "string",
				required: true,
				defaultValue: "user",
				input: false,
			},
		},
	},
	databaseHooks: {
		account: {
			create: {
				after: (a) =>
					(async (account: Account) => {
						logAuthEvent("AccountCreated", account.id);
					})(a),
			},
		},
		session: {
			create: {
				after: async (s) => {
					// const usr = await db.query.user.findFirst({
					//   where: eq(appSchema.user?.id, s.userId),
					// });
					const usr = s;

					if (!usr) {
						console.error(`[AuthEvent:SessionCreated] User not found for session `);
						return;
					}

					sendNewLoginEmail({
						device: s.userAgent,
						to: usr?.email,
						firstName: usr?.name,
						ipAddress: s.ipAddress,
						loginDate: s.createdAt,
					});
				},
			},
		},
		user: {
			create: {
				async before(user, _context) {
					const isAdmin = adminEmails.includes(user.email);
					let role: PossibleAuthRole = "user";

					if (isAdmin) {
						role = "admin";
					}

					return {
						data: {
							...user,
							emailVerified: isAdmin ? true : user.emailVerified,
							role,
						},
					};
				},

				after: async (u) => {
					if (!u.emailVerified) {
						return;
					}

					sendWelcomeEmail({
						to: u.email,
						firstName: u.name,
					});
				},
			},
		},
	},
	emailVerification: {
		sendOnSignUp: true,
		autoSignInAfterVerification: true,
		sendVerificationEmail: async ({ user, url }) => {
			sendEmailVerificationEmail({
				to: user.email,
				firstName: user.name,
				verificationUrl: url,
			});
		},

		async afterEmailVerification(user, _request) {
			sendWelcomeEmail({
				to: user.email,
				firstName: user.name,
			});
		},
	},
	emailAndPassword: {
		autoSignIn: true,
		enabled: true,
		maxPasswordLength: 128,
		minPasswordLength: 8,
		sendResetPassword: async ({ user, url }) => {
			sendResetPasswordEmail({
				to: user.email,
				firstName: user.name,
				resetPasswordUrl: url,
			});
		},
	},

	secret: process.env.BETTER_AUTH_SECRET,
	socialProviders: {
		google: {
			clientId: process.env.GOOGLE_CLIENT_ID ?? "",
			clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
			enabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
		},
	},
	trustedOrigins,
	appName: process.env.APP_NAME ?? "BetterAuth",
});

// Extract BetterAuth OpenAPI Schema at Bun boot
const authSchema = await auth.api.generateOpenAPISchema();

// BetterAuth paths don't come with tags, so we programmatically attach
const parsedAuthPaths = authSchema.paths as Record<string, Path>;
if (parsedAuthPaths) {
	for (const path in parsedAuthPaths) {
		const pathItem = parsedAuthPaths[path];

		for (const method in pathItem) {
			// Cast 'method' so TS knows it's a valid key of Path
			const methodKey = method as keyof Path;
			const operation = pathItem[methodKey];

			if (operation) {
				// Safety check to ensure it's an object
				if (!operation.tags) {
					operation.tags = [];
				}

				// if the operation is an array then ensure it has no other tags than "Better Auth"
				if (Array.isArray(operation.tags)) {
					operation.tags = operation.tags.filter((tag) => tag === "Better Auth");
				}

				if (!operation.tags.includes("Better Auth")) {
					operation.tags.push("Better Auth");
				}
			}
		}
	}
}

export const betterAuthOpenApiComponents = authSchema.components as Record<string, unknown>;
// oxlint-disable-next-line typescript/no-explicit-any
export const betterAuthParsedAuths = parsedAuthPaths as Record<string, any>;
