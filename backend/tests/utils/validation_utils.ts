import { paginationProperties } from "@database/typebox_types/utility_types";
import type { AppValidationError } from "@error";
import { type TObject } from "@sinclair/typebox";
import { getSchemaValidator, ValidationError } from "elysia";

export function validateMeta(meta: unknown): boolean {
  const validator = getSchemaValidator(paginationProperties.meta);

  const { error, success } = validator.safeParse(meta);

  if (!success) {
    console.error("Meta validation failed:", error);
    return false;
  }

  return true;
}

// Pre-compiled regexes at module scope to avoid re-allocating on every 422 error
const LEADING_SLASH_REGEX = /^\//;
const ALL_SLASHES_REGEX = /\//g;

export function validateSchema<T extends TObject>(schema: T, data: unknown): boolean {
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
  }

  return true;
}
