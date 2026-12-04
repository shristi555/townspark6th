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

/** Context callers pass when throwing or handling an error. */
export interface ErrorContext {
	operation?: string;
	user?: AppUserErrorContext;
	cause?: unknown;
	/** Arbitrary JSON-serializable metadata for debugging */
	meta?: Record<string, unknown>;
}

/** Full payload passed by an error provider to the table logger. */
export interface ErrorLogInput {
	message: string;
	probableCause: ProbableCause;
	status?: number;
	code?: string;
	route?: string;
	context?: ErrorContext;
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

function formatCause(cause: unknown): string {
	if (!cause) return "None";
	if (cause instanceof Error) return `${cause.name}: ${cause.message}`;
	if (typeof cause === "string") return cause;
	try {
		return JSON.stringify(cause);
	} catch {
		// oxlint-disable-next-line typescript/no-base-to-string
		return String(cause);
	}
}

function formatMeta(meta?: Record<string, unknown>): string {
	if (!meta || Object.keys(meta).length === 0) return "{}";
	try {
		return JSON.stringify(meta);
	} catch {
		return "[Unserializable Meta]";
	}
}

/** Formats an error + context into a flat record and logs it via console.table. */
export function logErrorTable({
	message,
	probableCause,
	status = 500,
	code = "UNKNOWN",
	route = "N/A",
	context = {},
}: ErrorLogInput): FlatErrorLog {
	const row: FlatErrorLog = {
		Timestamp: new Date().toISOString(),
		Status: status,
		Code: code,
		Route: route,
		ProbableCause: probableCause,
		Operation: context.operation ?? "N/A",
		Message: message,
		User: formatUser(context.user),
		UnderlyingError: formatCause(context.cause),
		Meta: formatMeta(context.meta),
	};

	console.table(row);
	return row;
}
