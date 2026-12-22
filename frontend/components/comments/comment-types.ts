const RTF = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const TIME_UNITS: ReadonlyArray<readonly [Intl.RelativeTimeFormatUnit, number]> = [
	["year", 60 * 60 * 24 * 365],
	["month", 60 * 60 * 24 * 30],
	["day", 60 * 60 * 24],
	["hour", 60 * 60],
	["minute", 60],
	["second", 1],
];

export function formatRelativeTime(date: Date | string): string {
	const target = date instanceof Date ? date : new Date(date);
	const diffSeconds = Math.round((target.getTime() - Date.now()) / 1000);

	for (const [unit, secondsInUnit] of TIME_UNITS) {
		if (Math.abs(diffSeconds) >= secondsInUnit || unit === "second") {
			return RTF.format(Math.trunc(diffSeconds / secondsInUnit), unit);
		}
	}
	return "just now";
}
