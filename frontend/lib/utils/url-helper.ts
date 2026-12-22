import type { z } from "zod";

export { cn } from "cn";

export type UrlSearchParams = Record<string, string | string[] | undefined>;
export type SearchPromise = Promise<UrlSearchParams>;
export type SearchParamsInput = UrlSearchParams | SearchPromise;

export type SearchFilterProps = {
	searchParams: SearchPromise;
};

function extractNormalizedParams(searchParams: UrlSearchParams): Record<string, string> {
	const normalized: Record<string, string> = {};

	for (const [key, raw] of Object.entries(searchParams)) {
		const value = Array.isArray(raw) ? raw.find((item) => item.trim() !== "") : raw;

		if (value === undefined) continue;

		const trimmed = value.trim();
		if (trimmed === "") continue;

		normalized[key] = trimmed;
	}

	return normalized;
}

export async function normalizeSearchFilters<T extends z.ZodObject>(
	searchParamsInput: SearchParamsInput,
	schema: T,
): Promise<z.output<T>> {
	const searchParams = await searchParamsInput;
	const normalized = extractNormalizedParams(searchParams);

	const firstPass = schema.safeParse(normalized);
	if (firstPass.success) {
		return firstPass.data;
	}

	let strippedAny = false;
	for (const issue of firstPass.error.issues) {
		const topKey = issue.path[0];
		if (typeof topKey === "string" && topKey in normalized) {
			delete normalized[topKey];
			strippedAny = true;
		}
	}

	if (strippedAny) {
		const secondPass = schema.safeParse(normalized);
		if (secondPass.success) {
			return secondPass.data;
		}
	}

	return schema.parse({});
}
