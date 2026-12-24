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
	if (!options?.$id) {
		return t.Numeric(options);
	}
	const { $id, ...innerOptions } = options;
	const schema = t.Numeric(innerOptions);
	schema.$id = $id;
	return schema;
}

type MinlessNumberOptions = Omit<NumberOptions, "minimum" | "error">;
export function positiveNumericValue(options?: MinlessNumberOptions) {
	return numericValue({
		...options,
		minimum: 0,
		error: "This value must be a positive number",
	});
}
