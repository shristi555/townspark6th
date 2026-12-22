"use client";

import { AuthService } from "@auth/auth_service";
import { createAppUser } from "@auth/user_class";
import {
    type ReactNode,
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";


export type AuthContextType = {
	user: AppUser;
	loading: boolean;
	serverSideErrors: BackendErrorFormat | null;
	signup: (options: SignupBody) => Promise<void>;
	login: (options: LoginBody) => Promise<void>;
	logout: () => Promise<void>;
	refreshUser: () => Promise<void>;
	loginWithGoogle: (options: GoogleLoginQuery) => Promise<void>;
	updateProfile: (options: UpdateProfileBody) => Promise<void>;
	changePassword: (options: ChangePasswordBody) => Promise<void>;
	forgotPassword: (options: ForgotPasswordBody) => Promise<void>;
	resetPassword: (options: ResetPasswordBody) => Promise<void>;
	sendVerificationEmail: (options: SendVerificationBody) => Promise<void>;
	revokeSession: (token: string) => Promise<void>;
	revokeOtherSessions: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export type AuthProviderProps = {
	children: ReactNode;
	/**
	 * Optional session fetched in a parent Next.js Server Component / layout.
	 * When provided, hydrates `user` synchronously on first paint with `loading = false`.
	 */
	initialUser?: AuthSession | null;
	/** Defaults to `NEXT_PUBLIC_API_URL` or `window.location.origin`. */
	apiBaseUrl?: string;
};

export function AuthProvider({
	children,
	initialUser: initialSession,
	apiBaseUrl,
}: AuthProviderProps) {
	const requestIdRef = useRef(0);

	const [user, setUser] = useState<AppUser>(() => createAppUser(initialSession));
	const [loading, setLoading] = useState<boolean>(() => initialSession == null);
	const [serverSideErrors, setServerSideErrors] = useState<BackendErrorFormat | null>(null);

	const refreshUser = useCallback(async () => {
		const requestId = ++requestIdRef.current;

		try {
			const { data } = await AuthService.getAppUser();
			if (requestId === requestIdRef.current) {
				setUser(data ?? createAppUser(null));
			}
		} finally {
			if (requestId === requestIdRef.current) {
				setLoading(false);
			}
		}
	}, []);

	useEffect(() => {
		if (initialSession) {
			setUser(createAppUser(initialSession));
			setLoading(false);
			return;
		}
		void refreshUser();
	}, [initialSession, refreshUser]);

	const signup = useCallback(async (options: SignupBody) => {
		setServerSideErrors(null);
		const { data, error } = await AuthService.signup(options);

		if (error) {
			setServerSideErrors(error.value);
			throw error;
		}

		if (data) {
			requestIdRef.current += 1;
			// refresh the router to rerun the server side
			await refreshUser();
		}
	}, []);

	const login = useCallback(async (options: LoginBody) => {
		setServerSideErrors(null);
		const { data, error } = await AuthService.login(options);

		if (error) {
			setServerSideErrors(error.value);
			throw error;
		}

		if (data) {
			requestIdRef.current += 1;
			await refreshUser();
		}
	}, []);

	const logout = useCallback(async () => {
		setServerSideErrors(null);
		const { error } = await AuthService.logout();

		if (error) {
			setServerSideErrors(error.value);
			throw error;
		}

		requestIdRef.current += 1;
		await refreshUser();
	}, []);

	const loginWithGoogle = useCallback(
		async (options?: GoogleLoginQuery) => {
			setServerSideErrors(null);
			window.location.assign(AuthService.getGoogleLoginUrl());
		},
		[apiBaseUrl],
	);

	const updateProfile = useCallback(
		async (options: UpdateProfileBody) => {
			setServerSideErrors(null);
			const  res  = await AuthService.updateProfile(options);

			if (res.error) {
				setServerSideErrors(res.error.value);
				throw res.error.value;
			}

			await refreshUser();
		},
		[refreshUser],
	);

	const changePassword = useCallback(
		async (options: ChangePasswordBody) => {
			setServerSideErrors(null);
			const { error } = await AuthService.changePassword(options);

			if (error) {
				setServerSideErrors(error);
				throw error;
			}

			await refreshUser();
		},
		[refreshUser],
	);

	const forgotPassword = useCallback(async (options: ForgotPasswordBody) => {
		setServerSideErrors(null);
		const { error } = await AuthService.forgotPassword(options);

		if (error) {
			setServerSideErrors(error);
			throw error;
		}
	}, []);

	const resetPassword = useCallback(async (options: ResetPasswordBody) => {
		setServerSideErrors(null);
		const { error } = await AuthService.resetPassword(options);

		if (error) {
			setServerSideErrors(error);
			throw error;
		}
	}, []);

	const sendVerificationEmail = useCallback(async (options: SendVerificationBody) => {
		setServerSideErrors(null);
		const { error } = await AuthService.sendVerificationEmail(options);

		if (error) {
			setServerSideErrors(error);
			throw error;
		}
	}, []);

	const revokeSession = useCallback(
		async (token: string) => {
			setServerSideErrors(null);
			const { error } = await AuthService.revokeSession(token);

			if (error) {
				setServerSideErrors(error);
				throw error;
			}

			await refreshUser();
		},
		[refreshUser],
	);

	const revokeOtherSessions = useCallback(async () => {
		setServerSideErrors(null);
		const { error } = await AuthService.revokeOtherSessions();

		if (error) {
			setServerSideErrors(error);
			throw error;
		}

		await refreshUser();
	}, [refreshUser]);

	const value = useMemo<AuthContextType>(
		() => ({
			user,
			loading,
			serverSideErrors,
			signup,
			login,
			logout,
			refreshUser,
			loginWithGoogle,
			updateProfile,
			changePassword,
			forgotPassword,
			resetPassword,
			sendVerificationEmail,
			revokeSession,
			revokeOtherSessions,
		}),
		[
			user,
			loading,
			serverSideErrors,
			signup,
			login,
			logout,
			refreshUser,
			loginWithGoogle,
			updateProfile,
			changePassword,
			forgotPassword,
			resetPassword,
			sendVerificationEmail,
			revokeSession,
			revokeOtherSessions,
		],
	);

	return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextType {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error("useAuth must be used within an <AuthProvider>");
	}
	return context;
}
