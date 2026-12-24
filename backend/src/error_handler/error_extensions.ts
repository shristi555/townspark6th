/** Provided internally by error classes/providers, not by callers. */
export type ProbableCause =
	| "Database"
	| "Better Auth"
	| "Payment Gateway"
	| "External API"
	| "Email (Resend)"
	| "Storage (R2/B2)"
	| "Unknown"
	| (string & {});

export type AppUserErrorContext =
	| {
			id: string;
			email?: string;
			role?: string;
			isGuide?: boolean;
	  }
	| string;

/** Full internal error context stored on AppError instances. */
export interface ErrorContext {
	message: string;
	operation: string;
	status: number;
	code: string;
	probableCause: ProbableCause;
	user?: AppUserErrorContext;
	cause?: unknown;
	meta?: Record<string, unknown>;
}

/** Partial context callers pass when throwing or enriching an error. */
export type CallerErrorContext = Partial<Omit<ErrorContext, "message">>;

/** Full payload passed by an error provider to the table logger. */
export interface ErrorLogInput extends ErrorContext {
	request?: Request;
	route: string;
}

export interface FlatErrorLog {
	Timestamp: string;
	Status: number;
	Code: string;
	Route: string;
	ProbableCause: string;
	Operation: string;
	Message: string;
	User: string;
	UnderlyingError: string;
	Meta: string;
	Request: string;
}

const REDACTED_HEADERS = new Set([
	"authorization",
	"cookie",
	"set-cookie",
	"x-api-key",
	"proxy-authorization",
]);

export function shouldLogError(): boolean {
	const flag = process.env.SILENT_LOG?.trim().toLowerCase();
	return flag !== "true" && flag !== "1" && flag !== "yes";
}

function formatUser(user?: AppUserErrorContext): string {
	if (!user) return "Not logged in";
	if (typeof user === "string") return user;

	return (
		[
			user.id,
			user.email && `(${user.email})`,
			user.role && `[${user.role}]`,
			user.isGuide && "<guide>",
		]
			.filter(Boolean)
			.join(" ") || "Not logged in"
	);
}

function formatCause(cause: unknown, depth = 0): string {
	if (!cause) return "None";
	if (depth > 4) return "[Max cause depth reached]";

	if (cause instanceof Error) {
		const extras: string[] = [];
		const rec = cause as unknown as Record<string, unknown>;
		if (typeof rec.code === "string") extras.push(`code=${rec.code}`);
		if (typeof rec.constraint === "string") extras.push(`constraint=${rec.constraint}`);
		if (typeof rec.detail === "string") extras.push(`detail=${rec.detail}`);

		const header = `${cause.name}: ${cause.message}${extras.length ? ` (${extras.join(", ")})` : ""}`;
		if (cause.cause) {
			return `${header} -> ${formatCause(cause.cause, depth + 1)}`;
		}
		return header;
	}

	if (typeof cause === "string") return cause;

	try {
		return JSON.stringify(cause);
	} catch {
		return String(JSON.stringify(cause));
	}
}

function formatMeta(meta?: Record<string, unknown>): string {
	if (!meta || Object.keys(meta).length === 0) return "{}";
	try {
		const seen = new WeakSet();
		return JSON.stringify(meta, (_key, value) => {
			if (typeof value === "object" && value !== null) {
				if (seen.has(value)) return "[Circular]";
				seen.add(value);
			}
			if (typeof value === "bigint") return value.toString();
			// oxlint-disable-next-line typescript/no-unsafe-return
			return value;
		});
	} catch {
		return "[Unserializable Meta]";
	}
}

function formatRequest(request?: Request): string {
	if (!request) return "No request";
	try {
		const safeHeaders: Record<string, string> = {};
		request.headers.forEach((value, key) => {
			safeHeaders[key] = REDACTED_HEADERS.has(key.toLowerCase()) ? "[REDACTED]" : value;
		});

		return JSON.stringify(
			{
				method: request.method,
				url: request.url,
				headers: safeHeaders,
				body: request.body ? "[body present]" : "[no body]",
			},
			null,
			2,
		);
	} catch {
		return "[Unserializable Request]";
	}
}

/** Formats an error + context into a flat record and logs it via console.table. */
export function logErrorTable({
	message,
	status,
	code,
	route,
	meta,
	operation,
	probableCause,
	cause,
	request,
	user,
}: ErrorLogInput): FlatErrorLog {
	const row: FlatErrorLog = {
		Timestamp: new Date().toISOString(),
		Status: status,
		Code: code,
		Route: route,
		ProbableCause: probableCause,
		Operation: operation || "N/A",
		Message: message,
		User: formatUser(user),
		UnderlyingError: formatCause(cause),
		Meta: formatMeta(meta),
		Request: formatRequest(request),
	};

	if (shouldLogError()) {
		console.table(row);
	}

	return row;
}
