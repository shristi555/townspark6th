import { encodeNormalBackendError } from "@api/client";

/**
 * Normalizes an Eden Treaty error wrapper into a `BackendErrorFormat` suitable for `useEdenForm`.
 */
export function normalizeEdenFormError(
	error: { value: unknown } | null | undefined,
	fallbackMessage: string,
): BackendErrorFormat | null {
	if (!error) return null;

	const val = error.value;
	if (val && typeof val === "object" && "message" in val && typeof val.message === "string") {
		const validationErrors =
			"validationErrors" in val && Array.isArray(val.validationErrors)
				? (val.validationErrors as BackendErrorFormat["validationErrors"])
				: [];
		return {
			message: val.message,
			validationErrors,
		};
	}

	if (typeof val === "string" && val.trim().length > 0) {
		return encodeNormalBackendError(val);
	}

	return encodeNormalBackendError(fallbackMessage);
}
