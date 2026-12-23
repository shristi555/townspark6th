import type { z } from "zod";

export { cn } from "cn";

export type UrlSearchParams = Record<string, string | string[] | undefined>;
export type SearchPromise = Promise<UrlSearchParams>;
export type SearchParamsInput = UrlSearchParams | SearchPromise;

export type SearchFilterProps = {
	searchParams: SearchPromise;
};

const DATE_PARAM_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateStr: string): boolean {
	if (!DATE_PARAM_RE.test(dateStr)) return false;
	const parts = dateStr.split("-").map(Number);
	const year = parts[0];
	const month = parts[1];
	const day = parts[2];
	if (year === undefined || month === undefined || day === undefined) return false;

	const date = new Date(Date.UTC(year, month - 1, day));
	return (
		date.getUTCFullYear() === year &&
		date.getUTCMonth() === month - 1 &&
		date.getUTCDate() === day
	);
}

export function toStartOfDayIso(dateStr: string): string | null {
	if (!isValidCalendarDate(dateStr)) return null;
	return `${dateStr}T00:00:00.000Z`;
}

export function toEndOfDayIso(dateStr: string): string | null {
	if (!isValidCalendarDate(dateStr)) return null;
	return `${dateStr}T23:59:59.999Z`;
}

function extractNormalizedParams(searchParams: UrlSearchParams): Record<string, unknown> {
	const normalized: Record<string, unknown> = {};

	for (const [key, raw] of Object.entries(searchParams)) {
		const value = Array.isArray(raw) ? raw.find((item) => item.trim() !== "") : raw;

		if (value === undefined) continue;

		const trimmed = value.trim();
		if (trimmed === "") continue;

		normalized[key] = trimmed;
	}

	const rawFrom = typeof normalized.from === "string" ? normalized.from : undefined;
	const rawTo = typeof normalized.to === "string" ? normalized.to : undefined;
	delete normalized.from;
	delete normalized.to;

	if (rawFrom && rawTo) {
		const start = toStartOfDayIso(rawFrom);
		const end = toEndOfDayIso(rawTo);
		if (start && end && start <= end) {
			normalized.timeRange = { start, end };
		}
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
