import {
    type EdenResponseFormat,
    type EdenSuccessResponseFormat,
    encodeNormalBackendError,
    getEden,
    unwrapEden,
} from "@api/client";
import { BACKEND_URL, FRONTEND_URL } from "@consts";

import { type AppUser, createAppUser } from "./user_class";

export const AuthService = {
	async signup(params: SignupBody) {
		const eden = await getEden();
		const res = await eden.auth.signup.post(params);

		const { error } = res;

		return res;
	},

	async login(params: LoginBody) {
		const eden = await getEden();
		const res = await eden.auth.login.post(params);
		return res;
	},

	async getSession() {
		const eden = await getEden();
		const res = await eden.auth.me.get();
		return res;
	},

	async getAppUser(): Promise<EdenSuccessResponseFormat<AppUser>> {
		const eden = await getEden();
		const res = unwrapEden(await eden.auth.me.get());

		if (res.error) {
			return {
				status: res.status,
				data: createAppUser(null),
				error: res.error,
			};
		}

		if (res.data == null) {
			return {
				status: 401,
				data: createAppUser(null),
				error: encodeNormalBackendError(
					"Could not fetch session, maybe you are not logged in",
				),
			};
		}

		return {
			status: res.status,
			data: createAppUser(res.data),
			error: null,
		};
	},

	/**
	 * Builds the browser redirect URL for Google OAuth.
	 * Use `window.location.href = AuthService.getGoogleLoginUrl(...)` instead of fetch/Eden
	 * so the browser follows the 302 redirect without CORS issues.
	 */
	getGoogleLoginUrl(query?: GoogleLoginQuery): string {
		const url = new URL("/auth/google-login", BACKEND_URL);
		url.searchParams.set("callbackURL", query?.callbackURL || FRONTEND_URL);

		const defaultNewUserCallbackUrl = new URL("/welcome", FRONTEND_URL);
		const defaultErrorCallbackUrl = new URL("/error", FRONTEND_URL);

		url.searchParams.set(
			"newUserCallbackURL",
			query?.newUserCallbackURL || defaultNewUserCallbackUrl.toString(),
		);

		url.searchParams.set(
			"errorCallbackURL",
			query?.errorCallbackURL || defaultErrorCallbackUrl.toString(),
		);

		return url.toString();
	},

	async updateProfile(
		params: UpdateProfileBody,
	): Promise<EdenResponseFormat<AuthStatusResponse>> {
		const eden = await getEden();
		return unwrapEden(await eden.auth.me.patch(params));
	},

	async changePassword(params: ChangePasswordBody): Promise<EdenResponseFormat<AuthResponse>> {
		const eden = await getEden();
		return unwrapEden(await eden.auth["change-password"].post(params));
	},

	async forgotPassword(
		params: ForgotPasswordBody,
	): Promise<EdenResponseFormat<AuthStatusResponse>> {
		const eden = await getEden();
		return unwrapEden(await eden.auth["forgot-password"].post(params));
	},

	async resetPassword(
		params: ResetPasswordBody,
	): Promise<EdenResponseFormat<AuthStatusResponse>> {
		const eden = await getEden();
		return unwrapEden(await eden.auth["reset-password"].post(params));
	},

	async sendVerificationEmail(
		params: SendVerificationBody,
	): Promise<EdenResponseFormat<AuthStatusResponse>> {
		const eden = await getEden();
		return unwrapEden(await eden.auth["send-verification-email"].post(params));
	},

	async verifyEmail(query: VerifyEmailQuery): Promise<EdenResponseFormat<AuthStatusResponse>> {
		const eden = await getEden();
		return unwrapEden(await eden.auth["verify-email"].get({ query }));
	},

	async logout() {
		const eden = await getEden();
		const res = await eden.auth.logout.post();
		return res;
	},

	async listSessions(): Promise<EdenResponseFormat<SessionRecord[]>> {
		const eden = await getEden();
		return unwrapEden(await eden.auth.sessions.get());
	},

	async revokeSession(token: string): Promise<EdenResponseFormat<AuthStatusResponse>> {
		const eden = await getEden();
		return unwrapEden(await eden.auth.sessions({ token }).delete());
	},

	async revokeOtherSessions(): Promise<EdenResponseFormat<AuthStatusResponse>> {
		const eden = await getEden();
		return unwrapEden(await eden.auth.sessions["revoke-others"].post());
	},
} as const;
