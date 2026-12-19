import type { Static, TSchema } from "elysia";
import { Elysia, t } from "elysia";

function Ref<T extends TSchema>(schema: T) {
  if (!schema.$id) {
    throw new Error("Schema must have an $id to be referenced");
  }

  return t.Unsafe<Static<T>>(t.Ref(schema.$id!));
}

const emailField = t.String({
  format: "email",
  description: "User's email address",
  examples: ["john.doe@example.com"],
});

const passwordField = t.String({
  minLength: 6,
  maxLength: 100,
  description: "User's password (6–100 characters)",
  examples: ["MySecurePassword123!"],
});

const uriField = (description: string) =>
  t.String({
    description,
    examples: ["https://example.com/dashboard"],
  });

const avatarFileField = t.File({
  maxSize: "10m",
  type: ["image/jpeg", "image/png", "image/gif", "image/webp"],
  description: "Profile avatar image (max 10MB)",
});

export const authUserSchema = t.Object(
  {
    id: t.String(),
    name: t.String(),
    email: t.String(),
    emailVerified: t.Boolean(),
    image: t.Nullable(t.String({ description: "URL of the user's profile image" })),
    role: t.String(),
    createdAt: t.Date(),
    updatedAt: t.Date(),
  },
  {
    description: "Authenticated user profile",

    $id: "AuthUser",
    title: "AuthUser",
  },
);

export const sessionRecordSchema = t.Object(
  {
    id: t.String(),
    userId: t.String(),
    token: t.String(),
    expiresAt: t.Date(),
    ipAddress: t.Nullable(t.String()),
    userAgent: t.Nullable(t.String()),
    impersonatedBy: t.Optional(t.Nullable(t.String())),
    createdAt: t.Date(),
    updatedAt: t.Date(),
  },
  {
    description: "Active session record",
    $id: "SessionRecord",
    title: "SessionRecord",
  },
);

export const authResponseSchema = t.Object(
  {
    user: Ref(authUserSchema),
    token: t.Nullable(t.String({ description: "Session token (null if verification is pending)" })),
    redirect: t.Optional(t.Boolean()),
    url: t.Optional(t.String()),
  },
  {
    description: "Returned on successful login or signup; session cookie is set automatically",
    $id: "AuthResponse",
    title: "AuthResponse",
  },
);

// it will be null if user is not logged in
export const authSessionSchema = t.Nullable(
  t.Object(
    {
      user: Ref(authUserSchema),
      session: Ref(sessionRecordSchema),
    },
    {
      description: "Current authenticated user and active session",
      $id: "AuthSessionData",
      title: "AuthSessionData",
    },
  ),
  {
    $id: "AuthSession",
    title: "AuthSession",
  },
);

export const fetchCurrentSessionResponseSchema = t.Object(
  {
    user: Ref(authUserSchema),
    session: Ref(sessionRecordSchema),
  },
  {
    description: "Current authenticated user and active session",
    $id: "CurrentAuthSession",
    title: "CurrentAuthSession",
  },
);

export const authStatusSchema = t.Object(
  {
    status: t.Boolean({ default: true }),
    message: t.Optional(t.String()),
  },
  {
    description: "Standard Better Auth status response",
    $id: "AuthStatus",
    title: "AuthStatus",
  },
);

export const authSuccessSchema = t.Object(
  {
    success: t.Boolean({ default: true }),
  },
  {
    description: "Standard Better Auth boolean success response",
    $id: "AuthSuccess",
    title: "AuthSuccess",
  },
);

export const authErrorSchema = t.Object(
  {
    code: t.Optional(t.String({ description: "Machine-readable Better Auth error code" })),
    message: t.String({ description: "Human-readable error message" }),
  },
  {
    description: "Standard Better Auth error response",
    $id: "AuthError",
    title: "AuthError",
  },
);

export const signupBodySchema = t.Object(
  {
    name: t.String({ minLength: 2, maxLength: 100, examples: ["John Doe"] }),
    email: emailField,
    password: passwordField,
    image: t.Optional(avatarFileField),
  },
  { $id: "SignupBody", title: "SignupBody" },
);

export const loginBodySchema = t.Object(
  {
    email: emailField,
    password: passwordField,
    callbackURL: t.Optional(uriField("Redirect URL after login")),
    rememberMe: t.Optional(
      t.BooleanString({ default: true, description: "Persist session across browser restarts" }),
    ),
  },
  { $id: "LoginBody", title: "LoginBody" },
);

export const googleLoginQuerySchema = t.Object(
  {
    callbackURL: uriField("Redirect URL after successful Google login"),
    newUserCallbackURL: t.Optional(uriField("Redirect URL for newly registered users")),
    errorCallbackURL: t.Optional(uriField("Redirect URL if OAuth fails")),
  },
  { $id: "GoogleLoginQuery", title: "GoogleLoginQuery" },
);

export const forgotPasswordBodySchema = t.Object(
  {
    email: emailField,
    redirectTo: uriField("Frontend URL where the user will enter their new password"),
  },
  { $id: "ForgotPasswordBody", title: "ForgotPasswordBody" },
);

export const resetPasswordBodySchema = t.Object(
  {
    newPassword: passwordField,
    token: t.String({ description: "Reset token from the password reset email" }),
  },
  { $id: "ResetPasswordBody", title: "ResetPasswordBody" },
);

export const changePasswordBodySchema = t.Object(
  {
    currentPassword: t.String({ description: "Current account password" }),
    newPassword: passwordField,
    revokeOtherSessions: t.Optional(
      t.Boolean({ default: false, description: "Log out all other active devices" }),
    ),
  },
  { $id: "ChangePasswordBody", title: "ChangePasswordBody" },
);

export const updateProfileBodySchema = t.Object(
  {
    name: t.Optional(t.String({ minLength: 2, maxLength: 100 })),
    image: t.Optional(avatarFileField),
  },
  { $id: "UpdateProfileBody", title: "UpdateProfileBody" },
);

export const sendVerificationBodySchema = t.Object(
  {
    email: emailField,
    callbackURL: t.Optional(uriField("Redirect URL after email verification")),
  },
  { $id: "SendVerificationBody", title: "SendVerificationBody" },
);

export const verifyEmailQuerySchema = t.Object(
  {
    token: t.String({ description: "Verification token from email" }),
    callbackURL: t.Optional(uriField("Optional redirect URL after verification")),
  },
  { $id: "VerifyEmailQuery", title: "VerifyEmailQuery" },
);

export type UserSelect = Static<typeof authUserSchema>;
export type SessionRecord = Static<typeof sessionRecordSchema>;
export type AuthSession = Static<typeof authSessionSchema>;
export type SignupBody = Static<typeof signupBodySchema>;
export type LoginBody = Static<typeof loginBodySchema>;

export type AuthSuccessResponse = Static<typeof authSuccessSchema>;
export type AuthStatusResponse = Static<typeof authStatusSchema>;

export type AuthResponse = Static<typeof authResponseSchema>;

export type ForgotPasswordBody = Static<typeof forgotPasswordBodySchema>;
export type ResetPasswordBody = Static<typeof resetPasswordBodySchema>;
export type ChangePasswordBody = Static<typeof changePasswordBodySchema>;
export type UpdateProfileBody = Static<typeof updateProfileBodySchema>;
export type SendVerificationBody = Static<typeof sendVerificationBodySchema>;
export type VerifyEmailQuery = Static<typeof verifyEmailQuerySchema>;
export type GoogleLoginQuery = Static<typeof googleLoginQuerySchema>;

export const authElysiaModels = new Elysia({
  name: "elysia-auth-models",
}).model({
  // Core & Responses
  AuthUser: authUserSchema,
  AuthSession: authSessionSchema,
  SessionRecord: sessionRecordSchema,
  SessionList: t.Array(Ref(sessionRecordSchema), {
    $id: "SessionList",
    title: "SessionList",
  }),
  AuthResponse: authResponseSchema,
  AuthStatus: authStatusSchema,
  AuthSuccess: authSuccessSchema,
  AuthError: authErrorSchema,

  CurrentAuthSession: fetchCurrentSessionResponseSchema,
  // Requests
  SignupBody: signupBodySchema,
  LoginBody: loginBodySchema,
  GoogleLoginQuery: googleLoginQuerySchema,
  ForgotPasswordBody: forgotPasswordBodySchema,
  ResetPasswordBody: resetPasswordBodySchema,
  ChangePasswordBody: changePasswordBodySchema,
  UpdateProfileBody: updateProfileBodySchema,
  SendVerificationBody: sendVerificationBodySchema,
  VerifyEmailQuery: verifyEmailQuerySchema,
});
