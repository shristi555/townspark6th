import { redirect } from "next/navigation";

export interface GuardOptions {
	/** Where to redirect when the user is NOT logged in (default: "/login") */
	loginRedirect?: string;
	/** Where to redirect when the user lacks permission (default: "/forbidden") */
	forbiddenRedirect?: string;
	/** Optional backend-compatible error context fields */
	operation?: string;
	user?: AppUserErrorContext;
	cause?: unknown;
	meta?: Record<string, unknown>;
}

// Narrowed version so callers never receive `string | undefined`
export type DefaultGuardOptions = {
	loginRedirect: string;
	forbiddenRedirect: string;
};

const defaultGuardOptions: DefaultGuardOptions = {
	loginRedirect: "/login",
	forbiddenRedirect: "/forbidden",
};

export const possibleUserRoles = ["user", "admin"] as const;
export type PossibleAuthRole = (typeof possibleUserRoles)[number];

export const adminRoles = ["admin"] as const satisfies readonly PossibleAuthRole[];
export type AdminUserRole = (typeof adminRoles)[number];

export const possibleNormalUserRoles = ["user"] as const satisfies readonly PossibleAuthRole[];
export type NormalUserRole = (typeof possibleNormalUserRoles)[number];

export const isAdminRole = (role?: string | null): role is AdminUserRole =>
	Boolean(role && (adminRoles as readonly string[]).includes(role));

export const isNormalUserRole = (role?: string | null): role is NormalUserRole =>
	Boolean(role && (possibleNormalUserRoles as readonly string[]).includes(role));

/** An AuthUser whose role is narrowed to an admin role. */
export type AdminUser = SuperUser & {
	readonly user: UserSelect & { role: AdminUserRole };
};

/** An AuthUser whose role is narrowed to a normal-user role. */
export type NormalUser = AuthUser & {
	readonly user: UserSelect & { role: NormalUserRole };
};

/** An AuthUser whose guide application has been approved. */
export type GuideUser = AuthUser & {
	readonly user: UserSelect & {
		role: PossibleAuthRole;
		isGuide: true;
	};
};

/** An OptionalUser that is definitively unauthenticated. */
export type UnauthenticatedUser = OptionalUser & {
	readonly user: undefined;
	readonly session: undefined;
	readonly id: undefined;
};

export type AppUserErrorContext =
	| {
			id: string;
			email?: string;
			role?: string;
			isGuide?: boolean;
	  }
	| string;

export abstract class AppUser {
	readonly user?: UserSelect;
	readonly session?: SessionRecord;
	readonly authSession?: AuthSession;

	constructor(session?: AuthSession | null) {
		if (session?.user && session?.session) {
			this.session = session.session;
			this.user = session.user;
			this.authSession = session;
		}
	}

	get id(): string | undefined {
		return this.user?.id;
	}

	get email(): string | undefined {
		return this.user?.email;
	}

	get name(): string | undefined {
		return this.user?.name;
	}

	/**
	 * Returns a simplified user context for error reporting and logging.
	 * If the user is not logged in, returns a string indicating unauthenticated status.
	 */
	get errorContext(): AppUserErrorContext {
		if (this.user) {
			return {
				id: this.user.id,
				email: this.user.email,
				role: this.user.role,
				isGuide: this.user.isGuide,
			};
		}
		return "Unauthenticated user";
	}

	get isEmailVerified(): boolean {
		return Boolean(this.user?.emailVerified);
	}

	get image(): string | undefined {
		return this.user?.image ?? undefined;
	}

	/**
	 * Type guard: Use inside `if (user.isLoggedIn()) { ... }`
	 * Automatically promotes `AppUser | OptionalUser` -> `AuthUser`
	 */
	isLoggedIn(): this is AuthUser {
		return Boolean(this.user && this.session);
	}

	/**
	 * Type guard: Checks if the current instance is logged in AND is an admin.
	 */
	isAdmin(): this is AdminUser {
		return this.isLoggedIn() && isAdminRole(this.user.role);
	}

	/**
	 * Type guard: Checks if the current instance is logged in AND is a normal user.
	 */
	isNormalUser(): this is NormalUser {
		return this.isLoggedIn() && isNormalUserRole(this.user.role);
	}

	/**
	 * Type guard: Checks if the current instance is logged in AND is an approved guide.
	 */
	isGuideUser(): this is GuideUser {
		return this.isLoggedIn() && Boolean(this.user.isGuide);
	}

	// -------------------------------------------------------------------------
	// Assertions (redirect on failure — the Next.js equivalent of throwing)
	// -------------------------------------------------------------------------

	/**
	 * Assertion: Promotes `AppUser | OptionalUser` to `AuthUser` in-place.
	 * Redirects to `loginRedirect` when there is no active session.
	 *
	 * Note: Caller variable MUST have an explicit type annotation for the
	 * assertion to narrow correctly (e.g. `const u: OptionalUser = ...`).
	 */
	requireLoggedIn(guardOptions?: GuardOptions): asserts this is AuthUser {
		if (!this.isLoggedIn()) {
			redirect(guardOptions?.loginRedirect ?? defaultGuardOptions.loginRedirect);
		}
	}

	/**
	 * Alias for `requireLoggedIn()` so `user.ensureLoggedIn()` works seamlessly.
	 */
	ensureLoggedIn(guardOptions?: GuardOptions): asserts this is AuthUser {
		this.requireLoggedIn(guardOptions);
	}

	/**
	 * Assertion: Ensures the user does NOT have an active session.
	 * Use this to protect login/signup routes from already-authenticated users.
	 * Redirects to `forbiddenRedirect` when a session exists.
	 */
	requireLoggedOut(guardOptions?: GuardOptions): asserts this is UnauthenticatedUser {
		if (this.isLoggedIn()) {
			redirect(guardOptions?.forbiddenRedirect ?? defaultGuardOptions.forbiddenRedirect);
		}
	}

	/**
	 * Assertion: Promotes `AppUser | OptionalUser | AuthUser` to `AdminUser` in-place.
	 * Redirects to `loginRedirect` if not authenticated, `forbiddenRedirect` if not an admin.
	 */
	ensureAdmin(guardOptions?: GuardOptions): asserts this is AdminUser {
		this.requireLoggedIn(guardOptions);
		if (!isAdminRole(this.user.role)) {
			redirect(guardOptions?.forbiddenRedirect ?? defaultGuardOptions.forbiddenRedirect);
		}
	}

	/**
	 * Assertion: Promotes `AppUser | OptionalUser | AuthUser` to `NormalUser` in-place.
	 * Redirects to `loginRedirect` if not authenticated, `forbiddenRedirect` if not a normal user.
	 */
	ensureNormalUser(guardOptions?: GuardOptions): asserts this is NormalUser {
		this.requireLoggedIn(guardOptions);
		if (!isNormalUserRole(this.user.role)) {
			redirect(guardOptions?.forbiddenRedirect ?? defaultGuardOptions.forbiddenRedirect);
		}
	}

	/**
	 * Assertion: Promotes `AppUser | OptionalUser | AuthUser` to `GuideUser` in-place.
	 * Redirects to `loginRedirect` if not authenticated, `forbiddenRedirect` if not a guide.
	 */
	ensureGuideUser(guardOptions?: GuardOptions): asserts this is GuideUser {
		this.requireLoggedIn(guardOptions);
		if (!this.user.isGuide) {
			redirect(guardOptions?.forbiddenRedirect ?? defaultGuardOptions.forbiddenRedirect);
		}
	}

	/**
	 * Generic role assertion: `user.ensureRole("admin")` or `user.ensureRole("user")`.
	 * Redirects to `loginRedirect` if not authenticated, `forbiddenRedirect` if role does not match.
	 */
	ensureRole<R extends PossibleAuthRole>(
		expectedRole: R,
		guardOptions?: GuardOptions,
	): asserts this is AuthUser & {
		readonly user: UserSelect & { role: R };
	} {
		this.requireLoggedIn(guardOptions);
		if (this.user.role !== expectedRole) {
			redirect(guardOptions?.forbiddenRedirect ?? defaultGuardOptions.forbiddenRedirect);
		}
	}
}

// ---------------------------------------------------------------------------
// OptionalUser — may or may not be authenticated
// ---------------------------------------------------------------------------

export class OptionalUser extends AppUser {}

// ---------------------------------------------------------------------------
// AuthUser — guaranteed to have an active session
// ---------------------------------------------------------------------------

export class AuthUser extends AppUser {
	declare readonly user: UserSelect;
	declare readonly session: SessionRecord;
	declare readonly authSession: AuthSession;

	constructor(session: AuthSession) {
		super(session);
		if (!session?.user || !session?.session) {
			// No valid session — send to login page
			redirect(defaultGuardOptions.loginRedirect);
		}
		this.user = session.user;
		this.session = session.session;
		this.authSession = session;
	}

	override get id(): string {
		return this.user.id;
	}

	override get email(): string {
		return this.user.email;
	}

	override get name(): string {
		return this.user.name;
	}
}

// ---------------------------------------------------------------------------
// Factory helper — mirrors backend `createAppUser` exactly
// ---------------------------------------------------------------------------

/**
 * Creates an `AuthUser` when a valid session is present, otherwise an `OptionalUser`.
 * This is the recommended entry point for constructing a user object from a session.
 */
export function createAppUser(session?: AuthSession | null): AppUser {
	return session?.user && session?.session ? new AuthUser(session) : new OptionalUser(session);
}

// ---------------------------------------------------------------------------
// SuperUser — AuthUser with admin role
// ---------------------------------------------------------------------------

export class SuperUser extends AuthUser {
	constructor(session: AuthSession) {
		super(session);
		if (!isAdminRole(this.user.role)) {
			// Authenticated but not an admin
			redirect(defaultGuardOptions.forbiddenRedirect);
		}
	}
}
