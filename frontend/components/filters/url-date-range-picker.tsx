"use client";

import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useMemo, useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { useUrlFilters } from "./use-url-filters";

export interface UrlDateRangePickerProps {
	fromParam?: string;
	toParam?: string;
	placeholder?: string;
	className?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

const MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
	month: "long",
	year: "numeric",
});

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
});

function toYmd(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, "0");
	const d = String(date.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

function parseYmd(ymd: string | null): Date | null {
	if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
	const parts = ymd.split("-").map(Number);
	const y = parts[0];
	const m = parts[1];
	const d = parts[2];
	if (y === undefined || m === undefined || d === undefined) return null;
	const date = new Date(y, m - 1, d);
	if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
		return null;
	}
	return date;
}

function formatTriggerLabel(from: string | null, to: string | null, placeholder: string): string {
	const startDate = parseYmd(from);
	const endDate = parseYmd(to);
	if (!startDate || !endDate) return placeholder;
	if (from === to) return SHORT_DATE_FORMATTER.format(startDate);
	return `${SHORT_DATE_FORMATTER.format(startDate)} – ${SHORT_DATE_FORMATTER.format(endDate)}`;
}

function getMonthGrid(year: number, month: number): Array<{ ymd: string; day: number } | null> {
	const firstDayOfWeek = new Date(year, month, 1).getDay();
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const cells: Array<{ ymd: string; day: number } | null> = [];

	for (let i = 0; i < firstDayOfWeek; i++) {
		cells.push(null);
	}
	for (let day = 1; day <= daysInMonth; day++) {
		cells.push({ ymd: toYmd(new Date(year, month, day)), day });
	}
	return cells;
}

export function UrlDateRangePicker({
	fromParam = "from",
	toParam = "to",
	placeholder = "Date range",
	className,
}: UrlDateRangePickerProps) {
	const { searchParams, updateParams } = useUrlFilters();

	const urlFrom = searchParams.get(fromParam);
	const urlTo = searchParams.get(toParam);
	const hasActiveRange = Boolean(parseYmd(urlFrom) && parseYmd(urlTo));

	const [open, setOpen] = useState(false);
	const [draftStart, setDraftStart] = useState<string | null>(urlFrom);
	const [draftEnd, setDraftEnd] = useState<string | null>(urlTo);
	const [hoverDay, setHoverDay] = useState<string | null>(null);

	const initialMonth = parseYmd(urlFrom) ?? new Date();
	const [viewYear, setViewYear] = useState(initialMonth.getFullYear());
	const [viewMonth, setViewMonth] = useState(initialMonth.getMonth());

	const cells = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
	const todayYmd = toYmd(new Date());

	const handleOpenChange = (nextOpen: boolean) => {
		setOpen(nextOpen);
		if (nextOpen) {
			setDraftStart(urlFrom);
			setDraftEnd(urlTo);
			setHoverDay(null);
			const anchor = parseYmd(urlFrom) ?? new Date();
			setViewYear(anchor.getFullYear());
			setViewMonth(anchor.getMonth());
		}
	};

	const applyPreset = (daysBack: number) => {
		const end = new Date();
		const start = new Date();
		start.setDate(end.getDate() - daysBack);
		updateParams({ [fromParam]: toYmd(start), [toParam]: toYmd(end) });
		setOpen(false);
	};

	const handleDayClick = (ymd: string) => {
		if (!draftStart || (draftStart && draftEnd)) {
			setDraftStart(ymd);
			setDraftEnd(null);
			return;
		}
		if (ymd < draftStart) {
			setDraftEnd(draftStart);
			setDraftStart(ymd);
		} else {
			setDraftEnd(ymd);
		}
	};

	const handleApply = () => {
		if (!draftStart) {
			updateParams({ [fromParam]: null, [toParam]: null });
		} else {
			updateParams({ [fromParam]: draftStart, [toParam]: draftEnd ?? draftStart });
		}
		setOpen(false);
	};

	const handleClear = () => {
		setDraftStart(null);
		setDraftEnd(null);
		updateParams({ [fromParam]: null, [toParam]: null });
		setOpen(false);
	};

	const goPrevMonth = () => {
		if (viewMonth === 0) {
			setViewYear((y) => y - 1);
			setViewMonth(11);
		} else {
			setViewMonth((m) => m - 1);
		}
	};

	const goNextMonth = () => {
		if (viewMonth === 11) {
			setViewYear((y) => y + 1);
			setViewMonth(0);
		} else {
			setViewMonth((m) => m + 1);
		}
	};

	// Effective preview range while selecting
	const previewEnd = draftEnd ?? (draftStart && hoverDay ? hoverDay : null);
	const [rangeMin, rangeMax] =
		draftStart && previewEnd
			? draftStart <= previewEnd
				? [draftStart, previewEnd]
				: [previewEnd, draftStart]
			: [draftStart, draftStart];

	return (
		<div className={cn("inline-flex items-center gap-1", className)}>
			<Popover open={open} onOpenChange={handleOpenChange}>
				<PopoverTrigger
					type="button"
					className={cn(
						"inline-flex h-10 items-center gap-2 rounded-lg border px-3 font-label text-label-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary cursor-pointer",
						hasActiveRange
							? "border-light-primary bg-light-secondary-container text-light-primary dark:border-dark-primary dark:bg-dark-secondary-container dark:text-dark-primary"
							: "border-light-outline bg-light-surface-container text-light-on-surface hover:bg-light-secondary-container dark:border-dark-outline dark:bg-dark-surface-container dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high",
					)}>
					<Calendar className="size-4 shrink-0" aria-hidden="true" />
					<span className="whitespace-nowrap">
						{formatTriggerLabel(urlFrom, urlTo, placeholder)}
					</span>
				</PopoverTrigger>

				<PopoverContent
					align="end"
					className="w-80 rounded-xl border border-light-outline bg-light-surface-container p-4 text-light-on-surface shadow-lg dark:border-dark-outline dark:bg-dark-surface-container dark:text-dark-on-surface">
					{/* Quick presets */}
					<div className="flex flex-wrap gap-1.5">
						{[
							{ label: "Today", days: 0 },
							{ label: "Last 7 days", days: 6 },
							{ label: "Last 30 days", days: 29 },
						].map((preset) => (
							<button
								key={preset.label}
								type="button"
								onClick={() => applyPreset(preset.days)}
								className="rounded-full border border-light-outline bg-light-surface px-2.5 py-1 font-label text-xs text-light-on-surface transition-colors hover:border-light-primary hover:bg-light-secondary-container hover:text-light-primary dark:border-dark-outline dark:bg-dark-surface dark:text-dark-on-surface dark:hover:border-dark-primary dark:hover:bg-dark-secondary-container dark:hover:text-dark-primary cursor-pointer">
								{preset.label}
							</button>
						))}
					</div>

					{/* Month navigation */}
					<div className="flex items-center justify-between pt-1">
						<button
							type="button"
							onClick={goPrevMonth}
							aria-label="Previous month"
							className="inline-flex size-8 items-center justify-center rounded-md hover:bg-light-secondary-container dark:hover:bg-dark-surface-container-high cursor-pointer">
							<ChevronLeft className="size-4" aria-hidden="true" />
						</button>
						<span className="font-title text-sm font-semibold">
							{MONTH_FORMATTER.format(new Date(viewYear, viewMonth, 1))}
						</span>
						<button
							type="button"
							onClick={goNextMonth}
							aria-label="Next month"
							className="inline-flex size-8 items-center justify-center rounded-md hover:bg-light-secondary-container dark:hover:bg-dark-surface-container-high cursor-pointer">
							<ChevronRight className="size-4" aria-hidden="true" />
						</button>
					</div>

					{/* Weekday header */}
					<div className="grid grid-cols-7 gap-1 text-center">
						{WEEKDAYS.map((day) => (
							<span
								key={day}
								className="py-1 font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
								{day}
							</span>
						))}

						{/* Day cells */}
						{cells.map((cell, idx) => {
							if (!cell) {
								return <span key={`empty-${idx}`} className="size-8" />;
							}

							const isStart = rangeMin === cell.ymd;
							const isEnd = rangeMax === cell.ymd;
							const isInRange =
								Boolean(rangeMin && rangeMax) &&
								cell.ymd > rangeMin! &&
								cell.ymd < rangeMax!;
							const isToday = cell.ymd === todayYmd;

							return (
								<button
									key={cell.ymd}
									type="button"
									onClick={() => handleDayClick(cell.ymd)}
									onMouseEnter={() => setHoverDay(cell.ymd)}
									onMouseLeave={() => setHoverDay(null)}
									className={cn(
										"inline-flex size-8 items-center justify-center rounded-md font-mono text-xs tabular-nums transition-colors cursor-pointer",
										isStart || isEnd
											? "bg-light-primary font-semibold text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary"
											: isInRange
												? "bg-light-secondary-container text-light-primary dark:bg-dark-secondary-container dark:text-dark-primary"
												: "hover:bg-light-secondary-container dark:hover:bg-dark-surface-container-high",
										isToday &&
											!isStart &&
											!isEnd &&
											"ring-1 ring-light-primary dark:ring-dark-primary",
									)}>
									{cell.day}
								</button>
							);
						})}
					</div>

					{/* Footer actions */}
					<div className="flex items-center justify-between gap-2 border-t border-light-outline pt-3 dark:border-dark-outline">
						<button
							type="button"
							onClick={handleClear}
							className="rounded-md px-2.5 py-1.5 font-label text-xs text-light-on-surface-variant hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:text-dark-on-surface cursor-pointer">
							Clear
						</button>
						<button
							type="button"
							onClick={handleApply}
							disabled={!draftStart}
							className="rounded-md bg-light-primary px-3 py-1.5 font-label text-xs font-semibold text-light-on-primary transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-dark-primary dark:text-dark-on-primary cursor-pointer disabled:cursor-not-allowed">
							Apply
						</button>
					</div>
				</PopoverContent>
			</Popover>

			{hasActiveRange && (
				<button
					type="button"
					onClick={handleClear}
					aria-label="Clear date range"
					className="inline-flex size-8 items-center justify-center rounded-lg border border-light-outline bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface dark:border-dark-outline dark:bg-dark-surface-container dark:text-dark-on-surface-variant dark:hover:text-dark-on-surface cursor-pointer">
					<X className="size-3.5" aria-hidden="true" />
				</button>
			)}
		</div>
	);
}

export default UrlDateRangePicker;
