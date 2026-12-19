import { t } from "elysia";

/**
 * This is the coereced boolean type, it will accept any of the following values:
 * - true, false
 *
 * ## Why do we need this?
 * - the frontend sends in multipart often, which converts all values to string,
 * - there is a well known issue in drizzle orm which when used raw sql queries and returned literal, `true` or `0` from db either sqlite or pg, sometimes fails to convert to boolean
 * - even the .mapWith(Boolean) on drizzle have failed many times,
 *
 * To encounter all these we use transform type so that the final result is same no matter what issues libraries have
 *
 * ## Why not t.BooleanString()?
 * - t.BooleanString() only accepts "true" or "false" as string, but we want to accept "1" or "0" as well, and also number 1 or 0 as well
 *
 * @param description
 * @param defaultValue
 * @returns
 */
export function coerecedBoolean(description: string, defaultValue?: boolean) {
  return t
    .Transform(
      t.Union([t.String(), t.Number(), t.Boolean(), t.BooleanString()], {
        description: `A indicator on ${description}`,
        error:
          "This value must be a boolean (true or false) or a string/number that can be coerced to boolean",
        examples: [true, false, "true", "false", 1, 0],
        default: defaultValue,
      }),
    )
    .Decode((value) => {
      if (typeof value == "boolean") {
        return value;
      }

      if (typeof value == "string") {
        const lower = value.toLowerCase();
        if (lower === "true" || lower === "1") {
          return true;
        } else if (lower === "false" || lower === "0") {
          return false;
        }
      }

      if (typeof value == "number") {
        if (value === 1) {
          return true;
        } else if (value === 0) {
          return false;
        }
      }

      throw new Error("Invalid boolean value");
    })
    .Encode((value) => Boolean(value));
}

export function booleanIndicator(description?: string, defaultValue?: boolean) {
  return coerecedBoolean(description ?? "a boolean indicator (true or false)", defaultValue);
}
