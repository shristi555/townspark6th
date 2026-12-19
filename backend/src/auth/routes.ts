import { Elysia, t } from "elysia";

import {
  type BackendErrorFormat,
  encodeNormalBackendError,
  globalErrorHandler,
  isBetterAuthHandledError,
} from "@/error_handler";
import {
  onlyLoggedProtection,
  onlyNotLoggedProtection,
  optionalAuthPlugin,
} from "@/route-macros/auth-macro";
import { anonymousImageStorage } from "@/storage";

import { auth } from "./better-auth-config";

import { authElysiaModels } from "./typebox-types";
import type { OptionalUser } from "./user_class";

async function safeRemoveFile(url?: string) {
  if (!url) return;
  try {
    await anonymousImageStorage.removeFile(url);
  } catch (error) {
    console.error(`Failed to clean up uploaded file (${url}):`, error);
  }
}

async function normalizeBetterAuthResponse(
  responseOrPromise: Response | Promise<Response>,
): Promise<Response> {
  const response = await responseOrPromise;
  if (response.status < 400) return response;

  let message = response.statusText || `Request failed with status ${response.status}`;
  try {
    const body: unknown = await response.clone().json();
    if (isBetterAuthHandledError(body)) {
      message = body.message;
    }
  } catch {
    // Keep the status-based fallback for non-JSON error responses.
  }

  const headers = new Headers(response.headers);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");

  const error: BackendErrorFormat = encodeNormalBackendError(message);
  return new Response(JSON.stringify(error), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const guestRoutes = new Elysia({ name: "auth-guest-routes" })
  .use(authElysiaModels)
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

      return normalizeBetterAuthResponse(response);
    },
    {
      body: "SignupBody",
      parse: "multipart/form-data",
      response: { 200: "AuthResponse", 422: "BackendErrorFormat", 502: "BackendErrorFormat" },
      detail: {
        summary: "Sign up",
        description:
          "Creates a new account with an optional avatar image and sets the session cookie.",
        operationId: "signUp",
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

      return normalizeBetterAuthResponse(result);
    },
    {
      body: "LoginBody",
      response: { 200: "AuthResponse" },
      detail: {
        summary: "Log in",
        description: "Authenticates with email and password and sets the session cookie.",
        operationId: "logIn",
      },
      parse: "application/json",
    },
  );

const googleLoginRoutes = new Elysia({ name: "auth-google-login-routes" })
  .use(authElysiaModels)
  .use(globalErrorHandler)
  .get(
    "/google-login",
    async ({ query, request }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      if (session) {
        const frontendUrl = process.env.FRONTEND_URL ?? new URL("/", request.url).origin;
        let callbackUrl = frontendUrl;

        if (query.callbackURL) {
          try {
            const candidate = new URL(query.callbackURL, frontendUrl);
            if (candidate.origin === new URL(frontendUrl).origin) {
              callbackUrl = candidate.toString();
            }
          } catch {
            callbackUrl = frontendUrl;
          }
        }

        return Response.redirect(callbackUrl, 302);
      }

      const response = await auth.api.signInSocial({
        body: { ...query, provider: "google" },
        headers: request.headers,
        asResponse: true,
      });

      if (!response.ok) return normalizeBetterAuthResponse(response);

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
        operationId: "loginWithGoogle",
      },
    },
  );

const publicRoutes = new Elysia({ name: "auth-public-routes" })
  .use(globalErrorHandler)
  .use(optionalAuthPlugin)
  .use(authElysiaModels)
  .post(
    "/forgot-password",
    ({ body, request }) =>
      normalizeBetterAuthResponse(
        auth.api.requestPasswordReset({
          body,
          headers: request.headers,
          asResponse: true,
        }),
      ),
    {
      body: "ForgotPasswordBody",
      response: { 200: "AuthStatus" },
      detail: {
        summary: "Request password reset",
        description: "Sends a password reset link if an account with the given email exists.",
        operationId: "requestPasswordReset",
      },
    },
  )
  .post(
    "/reset-password",
    ({ body, request }) =>
      normalizeBetterAuthResponse(
        auth.api.resetPassword({
          body,
          headers: request.headers,
          asResponse: true,
        }),
      ),
    {
      body: "ResetPasswordBody",
      response: { 200: "AuthStatus" },
      detail: {
        summary: "Reset password",
        description: "Resets the user's password using the token from the reset email.",
        operationId: "resetPassword",
      },
    },
  )
  .post(
    "/send-verification-email",
    ({ body, request }) =>
      normalizeBetterAuthResponse(
        auth.api.sendVerificationEmail({
          body,
          headers: request.headers,
          asResponse: true,
        }),
      ),
    {
      body: "SendVerificationBody",
      response: { 200: "AuthStatus" },
      detail: {
        summary: "Send verification email",
        description: "Sends or resends an email verification link to the user.",
        operationId: "sendVerificationEmail",
      },
    },
  )
  .get(
    "/verify-email",
    ({ query, request }) =>
      normalizeBetterAuthResponse(
        auth.api.verifyEmail({
          query,
          headers: request.headers,
          asResponse: true,
        }),
      ),
    {
      query: "VerifyEmailQuery",
      response: { 200: "AuthStatus" },
      detail: {
        summary: "Verify email",
        description: "Verifies the user's email address with a valid token.",
        operationId: "verifyEmail",
      },
    },
  )
  .get(
    "/me",
    ({ user }) => {
      const currentUser: OptionalUser = user;
      currentUser.requireLoggedIn({ operation: "getCurrentSession" });
      return {
        user: currentUser.user,
        session: currentUser.session,
      };
    },
    {
      response: { 200: "CurrentAuthSession" },
      detail: {
        summary: "Get current session",
        description: "Returns the authenticated user and active session details.",
        operationId: "getCurrentSession",
      },
    },
  );

const protectedRoutes = new Elysia({ name: "auth-protected-routes" })
  .use(globalErrorHandler)
  .use(authElysiaModels)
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

      return normalizeBetterAuthResponse(response);
    },
    {
      body: "UpdateProfileBody",
      parse: "multipart/form-data",
      response: { 200: "AuthStatus" },
      detail: {
        summary: "Update profile",
        description: "Updates the current user's name and/or avatar image.",
        operationId: "updateProfile",
      },
    },
  )
  .post(
    "/change-password",
    ({ body, request }) =>
      normalizeBetterAuthResponse(
        auth.api.changePassword({
          body,
          headers: request.headers,
          asResponse: true,
        }),
      ),
    {
      body: "ChangePasswordBody",
      response: { 200: "AuthResponse" },
      detail: {
        summary: "Change password",
        description: "Updates the current user's password and optionally revokes other sessions.",
        operationId: "changePassword",
      },
    },
  )
  .post(
    "/logout",
    ({ request }) =>
      normalizeBetterAuthResponse(
        auth.api.signOut({
          headers: request.headers,
          asResponse: true,
        }),
      ),
    {
      response: { 200: "AuthSuccess" },
      detail: {
        summary: "Log out",
        description: "Invalidates the current session and clears the session cookie.",
        operationId: "logOut",
      },
    },
  )
  .get(
    "/sessions",
    ({ request }) =>
      normalizeBetterAuthResponse(
        auth.api.listSessions({
          headers: request.headers,
          asResponse: true,
        }),
      ),
    {
      response: { 200: "SessionList" },
      detail: {
        summary: "List active sessions",
        description: "Returns all active sessions across devices for the current user.",
        operationId: "getAllActiveSessions",
      },
    },
  )
  .delete(
    "/sessions/:token",
    ({ params: { token }, request }) =>
      normalizeBetterAuthResponse(
        auth.api.revokeSession({
          body: { token },
          headers: request.headers,
          asResponse: true,
        }),
      ),
    {
      params: t.Object({
        token: t.String({ description: "Token of the session to revoke" }),
      }),
      response: { 200: "AuthStatus" },
      detail: {
        summary: "Revoke a session",
        description: "Logs out a specific device by its session token.",
        operationId: "revokeSpecificSession",
      },
    },
  )
  .post(
    "/sessions/revoke-others",
    ({ request }) =>
      normalizeBetterAuthResponse(
        auth.api.revokeOtherSessions({
          headers: request.headers,
          asResponse: true,
        }),
      ),
    {
      response: { 200: "AuthStatus" },
      detail: {
        summary: "Revoke other sessions",
        description: "Logs out all devices except the current session.",
        operationId: "revokeOtherSessions",
      },
    },
  );

export const authModule = new Elysia({
  prefix: "/auth",
  tags: ["Authentication"],
})
  .use(globalErrorHandler)
  .use(guestRoutes)
  .use(googleLoginRoutes)
  .use(publicRoutes)
  .use(protectedRoutes);
