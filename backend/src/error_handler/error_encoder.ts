import type { ValidationError } from "elysia";
import type { BackendErrorFormat, FieldError, UnprocessableEntityError } from "./typebox_types";

// Pre-compiled regexes at module scope to avoid re-allocating on every 422 error
const LEADING_SLASH_REGEX = /^\//;
const ALL_SLASHES_REGEX = /\//g;

export function encodeFieldError(
  error: ValidationError | Readonly<ValidationError>,
): UnprocessableEntityError {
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
  return validationErrorResponse;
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
