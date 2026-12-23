import type { ValidationError } from "elysia";

import type { BackendErrorFormat, FieldError, UnprocessableEntityError } from "./typebox_types";

// Pre-compiled regexes at module scope to avoid re-allocating on every 422 error
const LEADING_SLASHES_REGEX = /^\/+/;
const ARRAY_BRACKET_REGEX = /\[(\d+)\]/g;
const LEADING_OR_TRAILING_DOTS_REGEX = /^\.+|\.+$/g;
const JSON_POINTER_SLASH_REGEX = /~1/g;
const JSON_POINTER_TILDE_REGEX = /~0/g;

const GENERIC_UNION_MESSAGE = "Expected union value";

/**
 * Converts OpenAPI / RFC 6901 JSON Pointer paths (e.g. "/wards/0/name", "/a~1b")
 * or bracket paths (e.g. "wards[0].name") into React Hook Form compatible dot-paths ("wards.0.name").
 */
export function toRhfFieldPath(rawPath: string | undefined): string {
	if (!rawPath) return "root";

	const trimmed = rawPath.trim();
	if (!trimmed || trimmed === "/") return "root";

	if (trimmed.includes("/")) {
		const segments = trimmed
			.replace(LEADING_SLASHES_REGEX, "")
			.split("/")
			.filter((segment) => segment.length > 0)
			.map((segment) =>
				segment
					.replace(JSON_POINTER_SLASH_REGEX, "/")
					.replace(JSON_POINTER_TILDE_REGEX, "~"),
			);

		return segments.length > 0 ? segments.join(".") : "root";
	}

	const normalized = trimmed
		.replace(ARRAY_BRACKET_REGEX, ".$1")
		.replace(LEADING_OR_TRAILING_DOTS_REGEX, "");

	return normalized || "root";
}

function nonEmptyString(value: unknown): string | undefined {
	return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

function isGenericUnionError(err: FieldError): boolean {
	return (
		err.message === GENERIC_UNION_MESSAGE ||
		err.originalMessage === GENERIC_UNION_MESSAGE ||
		err.originalSummary === GENERIC_UNION_MESSAGE
	);
}

export function encodeFieldError(
	error: ValidationError | Readonly<ValidationError>,
): UnprocessableEntityError {
	const dedupedByPath = new Map<string, FieldError>();

	for (const err of error.all) {
		const cleanPath = toRhfFieldPath(err.path);
		const schema = (err as { schema?: Record<string, unknown> }).schema;
		const customSchemaError = nonEmptyString(schema?.error);
		const summary = nonEmptyString(err.summary);
		const originalMessage = nonEmptyString(err.message);

		const isMissingRequired =
			Boolean(summary?.includes("found: undefined")) ||
			originalMessage === "Expected required property";

		let fieldError: FieldError;

		if (isMissingRequired) {
			fieldError = {
				name: cleanPath,
				message:
					customSchemaError ??
					(cleanPath === "root"
						? "Required input was not provided"
						: `${cleanPath} is required`),
				originalMessage: err.message,
				originalSummary: err.summary,
				originalPath: err.path,
			};
		} else {
			const message =
				customSchemaError ??
				summary ??
				originalMessage ??
				(cleanPath === "root" ? "Invalid input" : `${cleanPath} is invalid`);

			fieldError = {
				name: cleanPath,
				message,
				originalMessage: err.message,
				originalSummary: err.summary,
				originalExpected: schema?.static,
				originalReceived: err.value,
				originalPath: err.path,
			};
		}

		const existing = dedupedByPath.get(cleanPath);
		if (!existing) {
			dedupedByPath.set(cleanPath, fieldError);
		} else if (isGenericUnionError(existing) && !isGenericUnionError(fieldError)) {
			// Prefer the concrete inner error over TypeBox's generic outer union wrapper
			dedupedByPath.set(cleanPath, fieldError);
		}
	}

	return [...dedupedByPath.values()];
}

export function encodeElysiaValidationError(
	error: ValidationError | Readonly<ValidationError>,
): BackendErrorFormat {
	return {
		message: "Validation failed please check all the fields and try again",
		validationErrors: encodeFieldError(error),
	};
}

export function encodeUnprocessableEntityError(
	error: UnprocessableEntityError,
): BackendErrorFormat {
	return {
		message: "Validation failed please check all the fields and try again",
		validationErrors: error,
	};
}

export function encodeNormalBackendError(error: string): BackendErrorFormat {
	return {
		message: error,
		validationErrors: [], // never undefined or null
	};
}
