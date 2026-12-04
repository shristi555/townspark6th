import type { Static } from "elysia";
import { t } from "elysia";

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
		format: "uri",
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
		isGuide: t.Boolean({ default: false, description: "Whether the user is a guide" }),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Authenticated user profile" },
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
	{ description: "Active session record" },
);

export const authResponseSchema = t.Object(
	{
		user: authUserSchema,
		token: t.Nullable(
			t.String({ description: "Session token (null if verification is pending)" }),
		),
		redirect: t.Optional(t.Boolean()),
		url: t.Optional(t.String()),
	},
	{ description: "Returned on successful login or signup; session cookie is set automatically" },
);

// it will be null if user is not logged in
export const authSessionSchema = t.Nullable(
	t.Object(
		{
			user: authUserSchema,
			session: sessionRecordSchema,
		},
		{ description: "Current authenticated user and active session" },
	),
);

export const authStatusSchema = t.Object(
	{
		status: t.Boolean({ default: true }),
		message: t.Optional(t.String()),
	},
	{ description: "Standard Better Auth status response" },
);

export const authSuccessSchema = t.Object(
	{
		success: t.Boolean({ default: true }),
	},
	{ description: "Standard Better Auth boolean success response" },
);

export const authErrorSchema = t.Object(
	{
		code: t.Optional(t.String({ description: "Machine-readable Better Auth error code" })),
		message: t.String({ description: "Human-readable error message" }),
	},
	{ description: "Standard Better Auth error response" },
);

export const signupBodySchema = t.Object({
	name: t.String({ minLength: 2, maxLength: 100, examples: ["John Doe"] }),
	email: emailField,
	password: passwordField,
	image: t.Optional(avatarFileField),
});

export const loginBodySchema = t.Object({
	email: emailField,
	password: passwordField,
	callbackURL: t.Optional(uriField("Redirect URL after login")),
	rememberMe: t.Optional(
		t.Boolean({ default: true, description: "Persist session across browser restarts" }),
	),
});

export const googleLoginQuerySchema = t.Object({
	callbackURL: uriField("Redirect URL after successful Google login"),
	newUserCallbackURL: t.Optional(uriField("Redirect URL for newly registered users")),
	errorCallbackURL: t.Optional(uriField("Redirect URL if OAuth fails")),
});

export const forgotPasswordBodySchema = t.Object({
	email: emailField,
	redirectTo: uriField("Frontend URL where the user will enter their new password"),
});

export const resetPasswordBodySchema = t.Object({
	newPassword: passwordField,
	token: t.String({ description: "Reset token from the password reset email" }),
});

export const changePasswordBodySchema = t.Object({
	currentPassword: t.String({ description: "Current account password" }),
	newPassword: passwordField,
	revokeOtherSessions: t.Optional(
		t.Boolean({ default: false, description: "Log out all other active devices" }),
	),
});

export const updateProfileBodySchema = t.Object({
	name: t.Optional(t.String({ minLength: 2, maxLength: 100 })),
	image: t.Optional(avatarFileField),
});

export const sendVerificationBodySchema = t.Object({
	email: emailField,
	callbackURL: t.Optional(uriField("Redirect URL after email verification")),
});

export const verifyEmailQuerySchema = t.Object({
	token: t.String({ description: "Verification token from email" }),
	callbackURL: t.Optional(uriField("Optional redirect URL after verification")),
});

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
