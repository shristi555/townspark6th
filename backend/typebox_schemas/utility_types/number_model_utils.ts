import { type NumberOptions } from "@sinclair/typebox";
import { t } from "elysia";

/**
 * use this for any number data.
 * the frontend often send data as form data,
 * and using t.Number will break many times, since
 * multipart payload is converted to string
 *
 * @param options options to be passed to the numeric type
 * @returns
 */
export function numericValue(options?: NumberOptions) {
  return t.Numeric(options);
}

type MinlessNumberOptions = Omit<NumberOptions, "minimum" | "error">;
export function positiveNumericValue(options?: MinlessNumberOptions) {
  return t.Numeric({
    ...options,
    minimum: 0,
    error: "This value must be a positive number",
  });
}
