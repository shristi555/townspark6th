import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export type FormattableDate = string | number | Date | null | undefined;

export const storyDateFormatter = new Intl.DateTimeFormat("en-US", {
	month: "long",
	day: "numeric",
	year: "numeric",
});

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const rangeFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "2-digit",
	year: "numeric",
});

// Hoisted to module scope to avoid array/object allocations per call
const RELATIVE_UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
	["year", 31_536_000],
	["month", 2_592_000],
	["week", 604_800],
	["day", 86_400],
	["hour", 3_600],
	["minute", 60],
];

function parseDate(input: FormattableDate): Date | null {
	if (input == null || input === "") return null;
	const date = input instanceof Date ? input : new Date(input);
	return Number.isNaN(date.getTime()) ? null : date;
}

export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}

export function formatDate(dateInput: FormattableDate): string {
	if (dateInput == null || dateInput === "") return "unknown";
	const date = parseDate(dateInput);
	return date ? storyDateFormatter.format(date) : "Invalid Date";
}

export function formatRelativeTime(dateInput: FormattableDate): string {
	if (dateInput == null || dateInput === "") return "unknown";
	const date = parseDate(dateInput);
	if (!date) return "Invalid Date";

	const diff = Math.trunc((date.getTime() - Date.now()) / 1000);
	const absDiff = Math.abs(diff);

	for (const [unit, seconds] of RELATIVE_UNITS) {
		if (absDiff >= seconds) {
			return rtf.format(Math.round(diff / seconds), unit);
		}
	}

	return "just now";
}

export function formatDateRange(start: FormattableDate, end: FormattableDate): string {
	if (start == null || start === "" || end == null || end === "") {
		return "Select dates";
	}

	const startDate = parseDate(start);
	const endDate = parseDate(end);

	return startDate && endDate
		? rangeFormatter.formatRange(startDate, endDate)
		: "Invalid Date Range";
}
