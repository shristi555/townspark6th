import { Elysia, t } from "elysia";

import {
	authErrorSchema,
	authResponseSchema,
	authSessionSchema,
	authStatusSchema,
	authSuccessSchema,
	authUserSchema,
	changePasswordBodySchema,
	forgotPasswordBodySchema,
	googleLoginQuerySchema,
	loginBodySchema,
	resetPasswordBodySchema,
	sendVerificationBodySchema,
	sessionRecordSchema,
	signupBodySchema,
	updateProfileBodySchema,
	verifyEmailQuerySchema,
} from "./typebox-types";

export const authModels = new Elysia({ name: "auth-models" }).model({
	// Core & Responses
	AuthUser: authUserSchema,
	AuthSession: authSessionSchema,
	SessionRecord: sessionRecordSchema,
	SessionList: t.Array(sessionRecordSchema),
	AuthResponse: authResponseSchema,
	AuthStatus: authStatusSchema,
	AuthSuccess: authSuccessSchema,
	AuthError: authErrorSchema,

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
