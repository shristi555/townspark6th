import { type AppErrorContext as ErrorContext, BadRequestError, UnauthorizedError } from "@error";

import type { AuthSession, SessionRecord, UserSelect } from "./typebox-types";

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

// Narrowed user helper types for automatic role promotion
export type AdminUser = SuperUser & {
	readonly user: UserSelect & { role: AdminUserRole };
};

export type NormalUser = AuthUser & {
	readonly user: UserSelect & { role: NormalUserRole };
};

export type GuideUser = AuthUser & {
	readonly user: UserSelect & {
		role: PossibleAuthRole;
		isGuide: true;
	}; // application must be approved to be a guide
};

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
	get isEmailVerified(): boolean {
		return Boolean(this.user?.emailVerified);
	}

	get image(): string | undefined {
		return this.user?.image ?? undefined;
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

	isGuideUser(): this is GuideUser {
		return this.isLoggedIn() && Boolean(this.user.isGuide);
	}

	/**
	 * Assertion: Promotes `AppUser | OptionalUser` to `AuthUser` in-place.
	 * Note: Caller variable MUST have an explicit type annotation (e.g. `const u: OptionalUser = ...`)
	 */
	requireLoggedIn(errorContext?: ErrorContext): asserts this is AuthUser {
		if (!this.isLoggedIn()) {
			throw UnauthorizedError("Authentication required. Please log in.", errorContext);
		}
	}

	/**
	 * Alias for `requireLoggedIn()` so `user.ensureLoggedIn()` works seamlessly.
	 */
	ensureLoggedIn(errorContext?: ErrorContext): asserts this is AuthUser {
		this.requireLoggedIn(errorContext);
	}

	/**
	 * Assertion: Ensures the user does NOT have an active session (e.g. signup/login routes).
	 */
	requireLoggedOut(errorContext?: ErrorContext): asserts this is UnauthenticatedUser {
		if (this.isLoggedIn()) {
			throw BadRequestError("You are already logged in.", errorContext);
		}
	}

	/**
	 * Assertion: Promotes `AppUser | OptionalUser | AuthUser` to `AdminAuthUser` in-place.
	 */
	ensureAdmin(errorContext?: ErrorContext): asserts this is AdminUser {
		this.requireLoggedIn(errorContext);
		if (!isAdminRole(this.user.role)) {
			throw UnauthorizedError("Access denied: Admin privileges required.", errorContext);
		}
	}

	/**
	 * Assertion: Promotes `AppUser | OptionalUser | AuthUser` to `NormalAuthUser` in-place.
	 */
	ensureNormalUser(errorContext?: ErrorContext): asserts this is NormalUser {
		this.requireLoggedIn(errorContext);
		if (!isNormalUserRole(this.user.role)) {
			throw BadRequestError(
				"Access denied:Only Normal user privileges required.",
				errorContext,
			);
		}
	}

	ensureGuideUser(errorContext?: ErrorContext): asserts this is GuideUser {
		this.requireLoggedIn(errorContext);

		if (!this.user.isGuide) {
			throw BadRequestError("Access denied: Guide privileges required.", errorContext);
		}
	}

	/**
	 * Generic Role Assertion: Call `user.ensureRole("admin")` or `user.ensureRole("user")`
	 */
	ensureRole<R extends PossibleAuthRole>(
		expectedRole: R,
		errorContext?: ErrorContext,
	): asserts this is AuthUser & {
		readonly user: UserSelect & { role: R };
	} {
		this.requireLoggedIn(errorContext);
		if (this.user.role !== expectedRole) {
			throw BadRequestError(`Access denied: Required role '${expectedRole}'.`, errorContext);
		}
	}
}

export class OptionalUser extends AppUser {}

export class AuthUser extends AppUser {
	declare readonly user: UserSelect;
	declare readonly session: SessionRecord;
	declare readonly authSession: AuthSession;

	constructor(session: AuthSession) {
		super(session);
		if (!session?.user || !session?.session) {
			throw BadRequestError("Cannot initialize AuthUser without an active session.");
		}
		this.user = session.user;
		this.session = session.session;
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

export function createAppUser(session?: AuthSession | null): OptionalUser | AuthUser {
	return session?.user && session?.session ? new AuthUser(session) : new OptionalUser(session);
}

export class SuperUser extends AuthUser {
	constructor(session: AuthSession) {
		super(session);
		if (!isAdminRole(this.user.role)) {
			throw BadRequestError("Cannot initialize SuperUser without admin privileges.");
		}
	}
}
