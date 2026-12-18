import { userRoles } from "@database/typebox_types/enums";
import {
	type AppErrorContext as ErrorContext,
	BadRequestError,
	ForbiddenError,
	UnauthorizedError,
} from "@error";

import type { AuthSession, SessionRecord, UserSelect } from "./typebox-types";

export const possibleUserRoles = userRoles;
export type PossibleAuthRole = (typeof possibleUserRoles)[number];

export const adminRoles = ["admin"] as const satisfies readonly PossibleAuthRole[];
export type AdminUserRole = (typeof adminRoles)[number];

export const officerOrAdminRoles = [
	"municipal_officer",
	"admin",
] as const satisfies readonly PossibleAuthRole[];
export type OfficerOrAdminRole = (typeof officerOrAdminRoles)[number];

export const officialStaffRoles = [
	"social_worker",
	"municipal_officer",
	"admin",
] as const satisfies readonly PossibleAuthRole[];
export type OfficialStaffRole = (typeof officialStaffRoles)[number];

export const possibleNormalUserRoles = ["citizen"] as const satisfies readonly PossibleAuthRole[];
export type NormalUserRole = (typeof possibleNormalUserRoles)[number];

export const isAdminRole = (role?: string | null): role is AdminUserRole =>
	Boolean(role && (adminRoles as readonly string[]).includes(role));

export const isOfficerOrAdminRole = (role?: string | null): role is OfficerOrAdminRole =>
	Boolean(role && (officerOrAdminRoles as readonly string[]).includes(role));

export const isOfficialStaffRole = (role?: string | null): role is OfficialStaffRole =>
	Boolean(role && (officialStaffRoles as readonly string[]).includes(role));

export const isNormalUserRole = (role?: string | null): role is NormalUserRole =>
	Boolean(role && (possibleNormalUserRoles as readonly string[]).includes(role));

// Narrowed user helper types for automatic role promotion
export type AdminUser = SuperUser & {
	readonly user: UserSelect & { role: AdminUserRole };
};

export type OfficerOrAdminUser = AuthUser & {
	readonly user: UserSelect & { role: OfficerOrAdminRole };
};

export type OfficialStaffUser = AuthUser & {
	readonly user: UserSelect & { role: OfficialStaffRole };
};

export type NormalUser = AuthUser & {
	readonly user: UserSelect & { role: NormalUserRole };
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

	get role(): PossibleAuthRole | undefined {
		return this.user?.role;
	}

	get isEmailVerified(): boolean {
		return Boolean(this.user?.emailVerified);
	}

	get image(): string | undefined {
		return this.user?.image ?? undefined;
	}

	get errorContext(): AppUserErrorContext {
		if (this.user) {
			return {
				id: this.user.id,
				email: this.user.email,
				role: this.user.role,
			};
		}
		return "Unauthenticated user";
	}

	isLoggedIn(): this is AuthUser {
		return Boolean(this.user && this.session);
	}

	isAdmin(): this is AdminUser {
		return this.isLoggedIn() && isAdminRole(this.user.role);
	}

	isMunicipalOfficer(): boolean {
		return this.isLoggedIn() && this.user.role === "municipal_officer";
	}

	isSocialWorker(): boolean {
		return this.isLoggedIn() && this.user.role === "social_worker";
	}

	isOfficerOrAdmin(): this is OfficerOrAdminUser {
		return this.isLoggedIn() && isOfficerOrAdminRole(this.user.role);
	}

	isOfficialStaff(): this is OfficialStaffUser {
		return this.isLoggedIn() && isOfficialStaffRole(this.user.role);
	}

	isCitizen(): this is NormalUser {
		return this.isLoggedIn() && isNormalUserRole(this.user.role);
	}

	isNormalUser(): this is NormalUser {
		return this.isCitizen();
	}

	requireLoggedIn(errorContext?: ErrorContext): asserts this is AuthUser {
		if (!this.isLoggedIn()) {
			throw UnauthorizedError("Authentication required. Please log in.", errorContext);
		}
	}

	ensureLoggedIn(errorContext?: ErrorContext): asserts this is AuthUser {
		this.requireLoggedIn(errorContext);
	}

	requireLoggedOut(errorContext?: ErrorContext): asserts this is UnauthenticatedUser {
		if (this.isLoggedIn()) {
			throw BadRequestError("You are already logged in.", errorContext);
		}
	}

	ensureAdmin(errorContext?: ErrorContext): asserts this is AdminUser {
		this.requireLoggedIn(errorContext);
		if (!isAdminRole(this.user.role)) {
			throw ForbiddenError("Access denied: Admin privileges required.", errorContext);
		}
	}

	ensureOfficerOrAdmin(errorContext?: ErrorContext): asserts this is OfficerOrAdminUser {
		this.requireLoggedIn(errorContext);
		if (!isOfficerOrAdminRole(this.user.role)) {
			throw ForbiddenError(
				"Access denied: Municipal Officer or Admin privileges required.",
				errorContext,
			);
		}
	}

	ensureOfficialStaff(errorContext?: ErrorContext): asserts this is OfficialStaffUser {
		this.requireLoggedIn(errorContext);
		if (!isOfficialStaffRole(this.user.role)) {
			throw ForbiddenError(
				"Access denied: Social Worker, Municipal Officer, or Admin privileges required.",
				errorContext,
			);
		}
	}

	ensureNormalUser(errorContext?: ErrorContext): asserts this is NormalUser {
		this.requireLoggedIn(errorContext);
		if (!isNormalUserRole(this.user.role)) {
			throw ForbiddenError("Access denied: Citizen privileges required.", errorContext);
		}
	}

	ensureRole<R extends PossibleAuthRole>(
		expectedRole: R,
		errorContext?: ErrorContext,
	): asserts this is AuthUser & {
		readonly user: UserSelect & { role: R };
	} {
		this.requireLoggedIn(errorContext);
		if (this.user.role !== expectedRole) {
			throw ForbiddenError(`Access denied: Required role '${expectedRole}'.`, errorContext);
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

	override get role(): PossibleAuthRole {
		return this.user.role;
	}
}

export function createAppUser(session?: AuthSession | null): OptionalUser | AuthUser {
	return session?.user && session?.session ? new AuthUser(session) : new OptionalUser(session);
}

export class SuperUser extends AuthUser {
	constructor(session: AuthSession) {
		super(session);
		if (!isAdminRole(this.user.role)) {
			throw ForbiddenError("Cannot initialize SuperUser without admin privileges.");
		}
	}
}
