import { type Static, Elysia, getSchemaValidator, t } from "elysia";

import { type BackendErrorFormat, globalErrorHandler } from "@/error_handler";
import {
	onlyLoggedProtection,
	onlyNotLoggedProtection,
	optionalAuthPlugin,
} from "@/route-macros/auth-macro";
import { anonymousImageStorage } from "@/storage";

import { auth } from "./better-auth-config";
import { authModels } from "./elysia_models";

async function safeRemoveFile(url?: string) {
	if (!url) return;
	try {
		await anonymousImageStorage.removeFile(url);
	} catch (error) {
		console.error(`Failed to clean up uploaded file (${url}):`, error);
	}
}

const betterAuthErrorResponseSchema = t.Object({
	message: t.String(),
});
export type BetterAuthErrorResponse = Static<typeof betterAuthErrorResponseSchema>;

const validator = getSchemaValidator(betterAuthErrorResponseSchema);

async function decodeBetterAuthErrorResponse(response: Response): Promise<BackendErrorFormat> {
	const newResp = response.clone();
	const resp = await newResp.json();

	const res = validator.parse(resp);
	return {
		message: res.message,
		validationErrors: [], // never undefined or null
	};
}

const guestRoutes = new Elysia({ name: "auth-guest-routes" })
	.use(authModels)
	.use(globalErrorHandler)
	.use(onlyNotLoggedProtection)
	.post(
		"/signup",
		async ({ body, request }) => {
			const { image: imageFile, ...rest } = body;

			const image = imageFile
				? await anonymousImageStorage.saveFile(imageFile, "avatar", "avatars")
				: undefined;

			const response = await auth.api.signUpEmail({
				body: { ...rest, image },
				headers: request.headers,
				asResponse: true,
			});

			if (!response.ok) {
				await safeRemoveFile(image);
			}

			return response;
		},
		{
			body: "SignupBody",
			parse: "multipart/form-data",
			response: { 200: "AuthResponse", 422: "backendErrorFormat", 502: "backendErrorFormat" },
			detail: {
				summary: "Sign up",
				description:
					"Creates a new account with an optional avatar image and sets the session cookie.",
			},
		},
	)
	.post(
		"/login",
		async ({ body, request }) => {
			const result = await auth.api.signInEmail({
				body,
				headers: request.headers,
				asResponse: true,
			});

			return result;
		},
		{
			body: "LoginBody",
			response: { 200: "AuthResponse" },
			detail: {
				summary: "Log in",
				description: "Authenticates with email and password and sets the session cookie.",
			},
			beforeHandle: ({ body }) => {
				console.log(`Handling the login for, ${JSON.stringify(body)}`);
			},
		},
	)
	.get(
		"/google-login",
		async ({ query, request }) => {
			const response = await auth.api.signInSocial({
				body: { ...query, provider: "google" },
				headers: request.headers,
				asResponse: true,
			});

			if (!response.ok) return response;

			const data = (await response.json()) as { url?: string };
			if (!data?.url) return response;

			const headers = new Headers(response.headers);
			headers.set("Location", data.url);
			headers.delete("Content-Type");
			return new Response(null, { status: 302, headers });
		},
		{
			query: "GoogleLoginQuery",
			detail: {
				summary: "Continue with Google",
				description: "Redirects the browser to Google's OAuth consent screen.",
			},
		},
	);

const publicRoutes = new Elysia({ name: "auth-public-routes" })
	.use(globalErrorHandler)
	.use(optionalAuthPlugin)
	.use(authModels)
	.post(
		"/forgot-password",
		({ body, request }) =>
			auth.api.requestPasswordReset({
				body,
				headers: request.headers,
				asResponse: true,
			}),
		{
			body: "ForgotPasswordBody",
			response: { 200: "AuthStatus" },
			detail: {
				summary: "Request password reset",
				description:
					"Sends a password reset link if an account with the given email exists.",
			},
		},
	)
	.post(
		"/reset-password",
		({ body, request }) =>
			auth.api.resetPassword({
				body,
				headers: request.headers,
				asResponse: true,
			}),
		{
			body: "ResetPasswordBody",
			response: { 200: "AuthStatus" },
			detail: {
				summary: "Reset password",
				description: "Resets the user's password using the token from the reset email.",
			},
		},
	)
	.post(
		"/send-verification-email",
		({ body, request }) =>
			auth.api.sendVerificationEmail({
				body,
				headers: request.headers,
				asResponse: true,
			}),
		{
			body: "SendVerificationBody",
			response: { 200: "AuthStatus" },
			detail: {
				summary: "Send verification email",
				description: "Sends or resends an email verification link to the user.",
			},
		},
	)
	.get(
		"/verify-email",
		({ query, request }) =>
			auth.api.verifyEmail({
				query,
				headers: request.headers,
				asResponse: true,
			}),
		{
			query: "VerifyEmailQuery",
			response: { 200: "AuthStatus" },
			detail: {
				summary: "Verify email",
				description: "Verifies the user's email address with a valid token.",
			},
		},
	)
	.get(
		"/me",
		({ user, status }) => {
			if (!user.isLoggedIn()) {
				return null;
			}
			return status(200, {
				user: user.user,
				session: user.session,
			});
		},
		{
			response: { 200: "AuthSession" },
			detail: {
				summary: "Get current session",
				description: "Returns the authenticated user and active session details.",
			},
		},
	);

const protectedRoutes = new Elysia({ name: "auth-protected-routes" })
	.use(globalErrorHandler)
	.use(authModels)
	.use(onlyLoggedProtection)

	.patch(
		"/me",
		async ({ body: { image: imageFile, name }, request }) => {
			const image = imageFile
				? await anonymousImageStorage.saveFile(imageFile, "avatar", "avatars")
				: undefined;

			const response = await auth.api.updateUser({
				body: { ...(name && { name }), ...(image && { image }) },
				headers: request.headers,
				asResponse: true,
			});

			if (!response.ok) {
				await safeRemoveFile(image);
			}

			return response;
		},
		{
			body: "UpdateProfileBody",
			parse: "multipart/form-data",
			response: { 200: "AuthStatus" },
			detail: {
				summary: "Update profile",
				description: "Updates the current user's name and/or avatar image.",
			},
		},
	)
	.post(
		"/change-password",
		({ body, request }) =>
			auth.api.changePassword({
				body,
				headers: request.headers,
				asResponse: true,
			}),
		{
			body: "ChangePasswordBody",
			response: { 200: "AuthResponse" },
			detail: {
				summary: "Change password",
				description:
					"Updates the current user's password and optionally revokes other sessions.",
			},
		},
	)
	.post(
		"/logout",
		({ request }) =>
			auth.api.signOut({
				headers: request.headers,
				asResponse: true,
			}),
		{
			response: { 200: "AuthSuccess" },
			detail: {
				summary: "Log out",
				description: "Invalidates the current session and clears the session cookie.",
			},
		},
	)
	.get(
		"/sessions",
		({ request }) =>
			auth.api.listSessions({
				headers: request.headers,
				asResponse: true,
			}),
		{
			response: { 200: "SessionList" },
			detail: {
				summary: "List active sessions",
				description: "Returns all active sessions across devices for the current user.",
			},
		},
	)
	.delete(
		"/sessions/:token",
		({ params: { token }, request }) =>
			auth.api.revokeSession({
				body: { token },
				headers: request.headers,
				asResponse: true,
			}),
		{
			params: t.Object({
				token: t.String({ description: "Token of the session to revoke" }),
			}),
			response: { 200: "AuthStatus" },
			detail: {
				summary: "Revoke a session",
				description: "Logs out a specific device by its session token.",
			},
		},
	)
	.post(
		"/sessions/revoke-others",
		({ request }) =>
			auth.api.revokeOtherSessions({
				headers: request.headers,
				asResponse: true,
			}),
		{
			response: { 200: "AuthStatus" },
			detail: {
				summary: "Revoke other sessions",
				description: "Logs out all devices except the current session.",
			},
		},
	);

export const authModule = new Elysia({
	prefix: "/auth",
	tags: ["Authentication"],
})
	.use(globalErrorHandler)
	.use(guestRoutes)
	.use(publicRoutes)
	.use(protectedRoutes);
