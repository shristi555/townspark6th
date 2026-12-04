import { type Static, type ValidationError, t } from "elysia";

function optionalString(description: string, examples?: string[]) {
	return t.Optional(t.String({ description, examples }));
}

function stringSchema(description: string, examples?: string[]) {
	return t.String({ description, examples });
}

function unknownSchema(description: string) {
	return t.Optional(t.Unknown({ description }));
}

export const fieldErrorSchema = t.Object({
	name: stringSchema("The name of the field that failed validation", [
		"email",
		"password",
		"username",
	]),
	message: t.String({
		description: "The validation error message",
		examples: ["Invalid email format", "Password must be at least 8 characters long"],
	}),
	originalMessage: optionalString("The original error message from the validation library"),
	originalSummary: optionalString(
		"The original summary given by the elysia validatior before we transformed it, (in most cases it is same as message)",
	),
	originalPath: optionalString(
		"The original error path, (this is openapi compaitable path like, /email)",
		["/email"],
	),
	originalExpected: unknownSchema("the expected type of content"),
	originalReceived: unknownSchema("The recieved content"),
	// Added optional type code so RHF criteriaMode="all" can group by error type
	type: optionalString("The type of error "),
});
export type FieldError = Static<typeof fieldErrorSchema>;
export const unprocessableEntityResponseSchema = t.Array(fieldErrorSchema, {
	description:
		"The validation errors that caused the 422 response, (expect at least one of these in 422 response)",
});

export type UnprocessableEntityError = Static<typeof unprocessableEntityResponseSchema>;

export const normalBackendErrorResponseSchema = t.String({
	description: "the message of error",
});
export type BackendErrorMessage = Static<typeof normalBackendErrorResponseSchema>;

/**
 * THis is the consistent backend error format
 * no matter what error is we always return this format and this format only
 */
export const backendErrorFormatSchema = t.Object({
	message: stringSchema("The error message"),
	validationErrors: unprocessableEntityResponseSchema, // always given
});

export type BackendErrorFormat = Static<typeof backendErrorFormatSchema>;

export const internalServerErrorResponseSchema = backendErrorFormatSchema;
export const badRequestErrorResponseSchema = backendErrorFormatSchema;
export const notFoundErrorResponseSchema = backendErrorFormatSchema;
export const forbiddenErrorResponseSchema = backendErrorFormatSchema;
export const unauthorizedErrorResponseSchema = backendErrorFormatSchema;
export const conflictErrorResponseSchema = backendErrorFormatSchema;
export const tooManyRequestsErrorResponseSchema = backendErrorFormatSchema;
export const serviceUnavailableErrorResponseSchema = backendErrorFormatSchema;
export const serviceNotImplementedErrorResponseSchema = backendErrorFormatSchema;

// Pre-compiled regexes at module scope to avoid re-allocating on every 422 error
const LEADING_SLASH_REGEX = /^\//;
const ALL_SLASHES_REGEX = /\//g;

export function encodeElysiaValidationError(error: ValidationError): BackendErrorFormat {
	const validationErrorResponse: FieldError[] = [];

	for (const err of error.all) {
		const cleanPath = err.path
			? err.path.replace(LEADING_SLASH_REGEX, "").replace(ALL_SLASHES_REGEX, ".")
			: "root";

		if (err.summary?.includes("found: undefined")) {
			validationErrorResponse.push({
				name: cleanPath,
				message: `${cleanPath} is required but was not provided`,
				originalMessage: err.message,
				originalSummary: err.summary,
			});
		} else {
			const customSchemaError =
				err.schema && "error" in err.schema && typeof err.schema.error === "string"
					? err.schema.error
					: `${cleanPath} is invalid`;

			validationErrorResponse.push({
				name: cleanPath,
				message: customSchemaError,
				originalMessage: err.message,
				originalSummary: err.summary,
				originalExpected: err.schema.static,
				originalReceived: err.value,
				originalPath: err.path,
			});
		}
	}
	return {
		message: "Validation failed please check all the fields and try again",
		validationErrors: validationErrorResponse,
	};
}

export function encodeNormalBackendError(error: string): BackendErrorFormat {
	return {
		message: error,
		validationErrors: [], // never undefined or null
	};
}
