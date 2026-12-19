import type { APIError } from "better-auth";
import { DrizzleError } from "drizzle-orm";

import type { ValidationError } from "elysia";
import {
  type CallerErrorContext,
  type ErrorContext,
  type FlatErrorLog,
  logErrorTable,
} from "./error_extensions";
import {
  type BackendErrorFormat,
  type UnprocessableEntityError,
  encodeFieldError,
  encodeNormalBackendError,
  encodeUnprocessableEntityError,
} from "./typebox_types";

type ErrorDefaults = Pick<ErrorContext, "operation" | "status" | "code" | "probableCause" | "meta">;

const BASE_ERROR_CONTEXT: ErrorDefaults = {
  operation: "Unknown",
  status: 500,
  code: "UNKNOWN",
  probableCause: "Unknown",
};

export abstract class AppError extends Error {
  private _context: ErrorContext;

  public get context(): Readonly<ErrorContext> {
    return this._context;
  }

  public get status(): number {
    return this._context.status;
  }

  public get code(): string {
    return this._context.code;
  }

  public get probableCause(): string {
    return this._context.probableCause;
  }

  public get operation(): string {
    return this._context.operation;
  }

  constructor(message: string, options?: CallerErrorContext) {
    super(message, { cause: options?.cause });
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);

    this._context = this.mergeContext(options);
  }

  protected mergeContext(context?: CallerErrorContext): ErrorContext {
    const defaultMeta = this.defaultErrorContext.meta;
    const currentMeta = this._context?.meta;
    const nextMeta = context?.meta;

    return {
      ...BASE_ERROR_CONTEXT,
      ...this.defaultErrorContext,
      ...this._context,
      ...context,
      message: this.message,
      ...(defaultMeta || currentMeta || nextMeta
        ? { meta: { ...defaultMeta, ...currentMeta, ...nextMeta } }
        : {}),
    };
  }

  /** Attaches late context (like `user` from the global handler) without overwriting existing fields. */
  public withContext(extra?: CallerErrorContext): this {
    if (!extra) return this;
    this._context = this.mergeContext({
      ...extra,
      user: this._context.user ?? extra.user,
    });
    return this;
  }

  protected abstract get defaultErrorContext(): ErrorDefaults;

  public log(route: string, request?: Request): FlatErrorLog {
    return logErrorTable({
      ...this._context,
      route,
      request,
    });
  }

  public toClientPayload(): BackendErrorFormat {
    return encodeNormalBackendError(this.message);
  }
}

export class _BadRequestError extends AppError {
  constructor(message = "Bad request.", context?: CallerErrorContext) {
    super(message, context);
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 400,
      code: "BAD_REQUEST",
      probableCause: "Unknown",
    };
  }
}

export class _UnauthorizedError extends AppError {
  constructor(message = "Unauthorized.", context?: CallerErrorContext) {
    super(message, context);
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 401,
      code: "UNAUTHORIZED",
      probableCause: "Better Auth",
    };
  }
}

export class _ForbiddenError extends AppError {
  constructor(
    message = "You do not have permission to perform this action.",
    context?: CallerErrorContext,
  ) {
    super(message, context);
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 403,
      code: "FORBIDDEN",
      probableCause: "Better Auth",
    };
  }
}
export class _NotFoundError extends AppError {
  constructor(message = "Resource not found.", context?: CallerErrorContext) {
    super(message, context);
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 404,
      code: "NOT_FOUND",
      probableCause: "Unknown",
    };
  }
}

class _ConflictError extends AppError {
  constructor(message = "Resource conflict.", context?: CallerErrorContext) {
    super(message, context);
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 409,
      code: "CONFLICT",
      probableCause: "Unknown",
    };
  }
}

class _InternalServerError extends AppError {
  constructor(
    message = "Something went wrong on our end, please try again later.",
    context?: CallerErrorContext,
  ) {
    super(message, context);
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 500,
      code: "INTERNAL_SERVER_ERROR",
      probableCause: "Unknown",
    };
  }
}

function buildValidationMeta(errors: UnprocessableEntityError): Record<string, unknown> {
  const meta: Record<string, unknown> = {};
  for (const error of errors) {
    const { name, ...other } = error;
    meta[name] = other;
  }
  return meta;
}

export class _PayloadValidationError extends AppError {
  public readonly validationErrors: UnprocessableEntityError;

  constructor(error: ValidationError | Readonly<ValidationError>, context?: CallerErrorContext) {
    const validationErrors = encodeFieldError(error);

    super("Validation failed, given data has issues.", {
      ...context,
      meta: {
        ...buildValidationMeta(validationErrors),
        ...context?.meta,
      },
    });

    this.validationErrors = validationErrors;
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 422,
      code: "VALIDATION",
      probableCause: "Invalid payload or form values given",
    };
  }

  override toClientPayload(): BackendErrorFormat {
    return encodeUnprocessableEntityError(this.validationErrors);
  }
}

class _ServiceNotImplementedError extends AppError {
  constructor(message = "Service not implemented.", context?: CallerErrorContext) {
    super(message, context);
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 501,
      code: "SERVICE_NOT_IMPLEMENTED",
      probableCause: "Unknown",
    };
  }
}

interface DbDriverErrorShape {
  code?: string;
  errno?: string | number;
  detail?: string;
  constraint?: string;
  table?: string;
  column?: string;
  severity?: string;
  message?: string;
}

const DB_ERROR_MAP: Record<string, { status: number; code: string; message: string }> = {
  // PostgreSQL & SQLite constraint / input errors
  "23505": {
    status: 409,
    code: "DB_UNIQUE_VIOLATION",
    message: "A record with this value already exists.",
  },
  SQLITE_CONSTRAINT_UNIQUE: {
    status: 409,
    code: "DB_UNIQUE_VIOLATION",
    message: "A record with this value already exists.",
  },
  "23503": {
    status: 400,
    code: "DB_FOREIGN_KEY_VIOLATION",
    message: "Referenced record does not exist.",
  },
  SQLITE_CONSTRAINT_FOREIGNKEY: {
    status: 400,
    code: "DB_FOREIGN_KEY_VIOLATION",
    message: "Referenced record does not exist.",
  },
  "23502": { status: 400, code: "DB_NOT_NULL_VIOLATION", message: "A required field is missing." },
  SQLITE_CONSTRAINT_NOTNULL: {
    status: 400,
    code: "DB_NOT_NULL_VIOLATION",
    message: "A required field is missing.",
  },
  "22P02": { status: 400, code: "DB_INVALID_INPUT", message: "Invalid input format." },
  // Availability / timeout errors
  "57014": { status: 503, code: "DB_TIMEOUT", message: "The request timed out. Please try again." },
  "08001": { status: 503, code: "DB_UNAVAILABLE", message: "Database is temporarily unavailable." },
  "08006": { status: 503, code: "DB_UNAVAILABLE", message: "Database is temporarily unavailable." },
  ECONNREFUSED: {
    status: 503,
    code: "DB_UNAVAILABLE",
    message: "Database is temporarily unavailable.",
  },
};

function extractDriverError(err: unknown): DbDriverErrorShape | undefined {
  const target = err instanceof DrizzleError && err.cause ? err.cause : err;
  if (target && typeof target === "object") {
    return target as DbDriverErrorShape;
  }
  return undefined;
}

export class _DatabaseError extends AppError {
  constructor(message = "Database error occurred.", context?: CallerErrorContext) {
    super(message, context);
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 500,
      code: "DATABASE_ERROR",
      probableCause: "Database",
    };
  }

  static fromDrizzleError(err: unknown, context?: CallerErrorContext): _DatabaseError {
    const driverErr = extractDriverError(err);
    const dbCode = driverErr?.code ?? (driverErr?.errno ? String(driverErr.errno) : undefined);
    const mapped = dbCode ? DB_ERROR_MAP[dbCode] : undefined;

    const rawMessage = err instanceof Error ? err.message : String(err);

    return new _DatabaseError(mapped?.message ?? "Database error occurred.", {
      ...context,
      status: context?.status ?? mapped?.status ?? 500,
      code: context?.code ?? mapped?.code ?? "DATABASE_ERROR",
      cause: err instanceof DrizzleError ? (err.cause ?? err) : err,
      meta: {
        ...context?.meta,
        rawMessage,
        ...(dbCode && { dbCode }),
        ...(driverErr?.constraint && { constraint: driverErr.constraint }),
        ...(driverErr?.table && { table: driverErr.table }),
        ...(driverErr?.column && { column: driverErr.column }),
        ...(driverErr?.detail && { detail: driverErr.detail }),
      },
    });
  }
}

export class _BetterAuthError extends AppError {
  constructor(error: APIError, context?: CallerErrorContext) {
    const status = typeof error.statusCode === "number" ? error.statusCode : 502;
    const body = error.body as { code?: string; message?: string } | undefined;

    // Never leak internal 5xx auth messages to the frontend
    const safeMessage =
      status >= 500
        ? "Authentication service error. Please try again later."
        : body?.message || error.message || "Authentication failed.";

    super(safeMessage, {
      ...context,
      status: context?.status ?? status,
      code: context?.code ?? body?.code ?? "AUTH_API_ERROR",
      probableCause: "Better Auth",
      cause: error,
      meta: {
        ...context?.meta,
        betterAuthName: error.name,
        betterAuthStatus: error.status,
        betterAuthCode: body?.code,
        betterAuthBody: error.body,
        betterAuthCause: error.cause,
      },
    });
  }

  protected override get defaultErrorContext(): ErrorDefaults {
    return {
      operation: "Unknown",
      status: 502,
      code: "AUTH_API_ERROR",
      probableCause: "Better Auth",
    };
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}

type BetterAuthHandledError = {
  message: string;
};

export function isBetterAuthHandledError(err: unknown): err is BetterAuthHandledError {
  return (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof err.message === "string" &&
    err.message.trim().length > 0
  );
}

/** Works reliably even when `APIError` is imported as a type or bundled across realms. */
export function isBetterAuthError(err: unknown): err is APIError {
  if (!(err instanceof Error)) return false;
  const candidate = err as unknown as Record<string, unknown>;
  return err.name === "APIError" && typeof candidate.statusCode === "number" && "body" in candidate;
}

export function isDrizzleOrDbError(err: unknown): boolean {
  if (err instanceof DrizzleError) return true;
  const driverErr = extractDriverError(err);
  if (!driverErr?.code) return false;
  return driverErr.code in DB_ERROR_MAP || /^[0-9A-Z]{5}$/.test(driverErr.code);
}

export function isNormalError(err: unknown): err is Error {
  return (
    err instanceof Error && !isAppError(err) && !isBetterAuthError(err) && !isDrizzleOrDbError(err)
  );
}

export function hasMessage(err: unknown): err is { message: string } {
  return (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as any).message === "string"
  );
}

/** Converts any thrown error into a structured AppError without leaking internals. */
export function toAppError(err: unknown, context?: CallerErrorContext): AppError {
  if (isAppError(err)) {
    return err.withContext(context);
  }
  if (isBetterAuthError(err)) {
    return new _BetterAuthError(err, context);
  }
  if (isDrizzleOrDbError(err)) {
    return _DatabaseError.fromDrizzleError(err, context);
  }

  // Always use the generic client message; keep the raw error in `cause` for logs only.
  return new _InternalServerError(undefined, {
    ...context,
    cause: err,
  });
}

export function BadRequestError(message?: string, context?: CallerErrorContext): never {
  throw new _BadRequestError(message, context);
}

export function UnauthorizedError(message?: string, context?: CallerErrorContext): never {
  throw new _UnauthorizedError(message, context);
}

export function ForbiddenError(message?: string, context?: CallerErrorContext): never {
  throw new _ForbiddenError(message, context);
}

export function NotFoundError(message?: string, context?: CallerErrorContext): never {
  throw new _NotFoundError(message, context);
}

export function ConflictError(message?: string, context?: CallerErrorContext): never {
  throw new _ConflictError(message, context);
}

export function InternalServerError(message?: string, context?: CallerErrorContext): never {
  throw new _InternalServerError(message, context);
}

export function ServiceNotImplementedError(message?: string, context?: CallerErrorContext): never {
  throw new _ServiceNotImplementedError(message, context);
}

export function DatabaseError(message?: string, context?: CallerErrorContext): never {
  throw new _DatabaseError(message, context);
}

export function DrizzleDatabaseError(err: unknown, context?: CallerErrorContext): never {
  throw _DatabaseError.fromDrizzleError(err, context);
}

export function BetterAuthError(error: APIError, context?: CallerErrorContext): never {
  throw new _BetterAuthError(error, context);
}
