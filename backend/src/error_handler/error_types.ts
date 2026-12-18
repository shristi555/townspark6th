import type { APIError } from "better-auth";
import { DrizzleError } from "drizzle-orm";
import { InvalidFileType } from "elysia";

import {
	type ErrorContext,
	type ErrorLogInput,
	type ProbableCause,
	logErrorTable,
} from "./error_extensions";

export interface AppErrorContext extends ErrorContext {
	route?: string;
}

const ShouldLogError = Boolean(process.env.SILENT_LOG) !== false;

export class AppError extends Error {
	public readonly status: number;
	public readonly code: string;
	public readonly probableCause: ProbableCause;
	public readonly context: AppErrorContext;

	constructor(options: {
		message: string;
		status?: number;
		code?: string;
		probableCause?: ProbableCause;
		context?: AppErrorContext;
	}) {
		super(options.message);
		this.name = new.target.name;
		this.status = options.status ?? 500;
		this.code = options.code ?? "INTERNAL_SERVER_ERROR";
		this.probableCause = options.probableCause ?? "Unknown";
		this.context = options.context ?? {};

		if (options.context?.cause) {
			this.cause = options.context.cause;
		}

		this.log();
	}

	public toLogInput(route?: string): ErrorLogInput {
		return {
			message: this.message,
			probableCause: this.probableCause,
			status: this.status,
			code: this.code,
			route: route ?? this.context.route,
			context: this.context,
		};
	}

	public log(route?: string): void {
		logErrorTable(this.toLogInput(route));
	}
}

class _InternalServerError extends AppError {
	constructor(
		message = "Something went wrong on our end, please try again later.",
		context?: AppErrorContext,
	) {
		super({
			message,
			status: 500,
			code: "INTERNAL_SERVER_ERROR",
			probableCause: "Unknown",
			context,
		});
	}
}

class _ServiceNotImplementedError extends AppError {
	constructor(message = "Service not implemented.", context?: AppErrorContext) {
		super({
			message,
			status: 501,
			code: "SERVICE_NOT_IMPLEMENTED",
			probableCause: "Unknown",
			context,
		});
	}
}

class _InvalidImageTypeError extends InvalidFileType {
	static expectedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

	constructor(recievedType?: string, context?: AppErrorContext) {
		super(
			"file",
			_InvalidImageTypeError.expectedTypes,
			`Invalid image type provided, please provide a valid image file. Received type: ${recievedType ?? "unknown"}`,
		);
		this.name = new.target.name;
		this.status = 422;
		this.code = "INVALID_IMAGE_TYPE";
		logErrorTable({
			message: this.message,
			probableCause: "Storage (R2/B2)",
			status: this.status,
			code: this.code,
			route: context?.route,
			context,
		});
	}

	// constructor(property: string, expected: string | string[], message?: string) {
	// 	super(property, expected, message ?? "Invalid image type provided.");
	// }
}

class _DatabaseError extends AppError {
	constructor(message = "Database error occurred.", context?: AppErrorContext) {
		super({ message, status: 500, code: "DATABASE_ERROR", probableCause: "Database", context });
	}

	static fromDrizzleError(err: unknown, context: AppErrorContext = {}): _DatabaseError {
		const rawMessage = err instanceof Error ? err.message : String(err);
		return new _DatabaseError("Database error occurred.", {
			...context,
			cause: err instanceof DrizzleError ? (err.cause ?? err) : err,
			meta: { ...context.meta, rawMessage },
		});
	}
}

class _NotFoundError extends AppError {
	constructor(message = "Resource not found.", context?: AppErrorContext) {
		super({ message, status: 404, code: "NOT_FOUND", probableCause: "Unknown", context });
	}
}

class _BadRequestError extends AppError {
	constructor(message = "Bad request.", context?: AppErrorContext) {
		super({ message, status: 400, code: "BAD_REQUEST", probableCause: "Unknown", context });
	}
}

class _UnauthorizedError extends AppError {
	constructor(message = "Unauthorized.", context?: AppErrorContext) {
		super({
			message,
			status: 401,
			code: "UNAUTHORIZED",
			probableCause: "Better Auth",
			context,
		});
	}
}

class _ForbiddenError extends AppError {
	constructor(message = "Forbidden.", context?: AppErrorContext) {
		super({
			message,
			status: 403,
			code: "FORBIDDEN",
			probableCause: "Better Auth",
			context,
		});
	}
}

class _ConflictError extends AppError {
	constructor(message = "Resource already exists.", context?: AppErrorContext) {
		super({
			message,
			status: 409,
			code: "CONFLICT",
			probableCause: "Database",
			context,
		});
	}
}

export class _BetterAuthError extends AppError {
	constructor(error: APIError, context?: AppErrorContext) {
		super({
			message: error.message,
			status: error.statusCode ?? 502,
			code: "Auth API Error",
			probableCause: "Better Auth",
			context: {
				...context,
				cause: error,
				meta: {
					betterAuthErrorCause: error.cause,
					betterAuthErrorBody: JSON.stringify(error.body),
					betterAuthErrorName: error.name,
				},
			},
		});
	}
}

/**
 * Error thrower helper factory methods, so that we can throw it as a function call instead of `throw new AppError(...)` every time.
 * use it as,
 * throw BadRequestError("Invalid input", { operation: "createUser", user: { id: "123" } });
 */
export function BadRequestError(message?: string, context?: AppErrorContext): never {
	throw new _BadRequestError(message, context);
}

export function UnauthorizedError(message?: string, context?: AppErrorContext): never {
	throw new _UnauthorizedError(message, context);
}

export function ForbiddenError(message?: string, context?: AppErrorContext): never {
	throw new _ForbiddenError(message, context);
}

export function ConflictError(message?: string, context?: AppErrorContext): never {
	throw new _ConflictError(message, context);
}

export function NotFoundError(message?: string, context?: AppErrorContext): never {
	throw new _NotFoundError(message, context);
}

export function InternalServerError(message?: string, context?: AppErrorContext): never {
	throw new _InternalServerError(message, context);
}

export function ServiceNotImplementedError(message?: string, context?: AppErrorContext): never {
	throw new _ServiceNotImplementedError(message, context);
}

export function DatabaseError(message?: string, context?: AppErrorContext): never {
	throw new _DatabaseError(message, context);
}

export function BetterAuthError(error: APIError, context?: AppErrorContext): never {
	throw new _BetterAuthError(error, context);
}

export function InvalidImageError(recievedType?: string, context?: AppErrorContext): never {
	throw new _InvalidImageTypeError(recievedType, context);
}

export function isAppError(err: unknown): err is AppError {
	return err instanceof AppError;
}
