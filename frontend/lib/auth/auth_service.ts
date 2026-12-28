import { getEden } from "@api/client";

import { BACKEND_URL, FRONTEND_URL } from "@/lib/const";

import { createAppUser } from "./user_class";

export const AuthService = {
	async signup(params: SignupBody) {
		const eden = await getEden();
		const res = await eden.auth.signup.post(params);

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

	async getAppUser(): Promise<AppUser> {
		const res = await this.getSession();
		if (res.error) {
			if (res.error.status != 401) {
				console.error(
					`Error fetching session, ${JSON.stringify(res.error.value, null, 2)}`,
				);
			}
			return createAppUser(null);
		}

		if (!res.data) {
			console.log("No session found");
		}

		return createAppUser(res.data);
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

	async updateProfile(params: UpdateProfileBody) {
		const eden = await getEden();
		return await eden.auth.me.patch(params);
	},

	async changePassword(params: ChangePasswordBody) {
		const eden = await getEden();
		return await eden.auth["change-password"].post(params);
	},

	async forgotPassword(params: ForgotPasswordBody) {
		const eden = await getEden();
		return await eden.auth["forgot-password"].post(params);
	},

	async resetPassword(params: ResetPasswordBody) {
		const eden = await getEden();
		return await eden.auth["reset-password"].post(params);
	},

	async sendVerificationEmail(params: SendVerificationBody) {
		const eden = await getEden();
		return await eden.auth["send-verification-email"].post(params);
	},

	async verifyEmail(query: VerifyEmailQuery) {
		const eden = await getEden();
		return await eden.auth["verify-email"].get({ query });
	},

	async logout() {
		const eden = await getEden();
		const res = await eden.auth.logout.post();
		return res;
	},

	async listSessions() {
		const eden = await getEden();
		return await eden.auth.sessions.get();
	},

	async revokeSession(token: string) {
		const eden = await getEden();
		return await eden.auth.sessions({ token }).delete();
	},

	async revokeOtherSessions() {
		const eden = await getEden();
		return await eden.auth.sessions["revoke-others"].post();
	},
} as const;
