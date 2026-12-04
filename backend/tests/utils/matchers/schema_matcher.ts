import type { AppValidationError } from "@error";
import { type TSchema, getSchemaValidator, ValidationError } from "elysia";
import { type MatcherResult, fail, format, ok } from "./helpers";

export function checkSchema(received: unknown, schema: TSchema): MatcherResult {
  const errors = validateSchema(schema, received);

  if (errors) {
    return fail(
      () => `schema validation failed:\n${format(errors)}\nReceived:\n${format(received)}`,
    );
  }

  return ok(() => `expected value not to match schema, but it passed:\n${format(received)}`);
}

// Pre-compiled regexes at module scope to avoid re-allocating on every 422 error
const LEADING_SLASH_REGEX = /^\//;
const ALL_SLASHES_REGEX = /\//g;

export function validateSchema<T extends TSchema>(
  schema: T,
  data: unknown,
): AppValidationError[] | null {
  const validator = getSchemaValidator(schema);
  const { success } = validator.safeParse(data);

  if (!success) {
    const error = new ValidationError("Schema validation failed", validator, data);

    const validationErrorResponse: AppValidationError[] = [];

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

  return null; // indicates that the data is valid according to the schema
}
