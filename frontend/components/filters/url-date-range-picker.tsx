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
						"inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
						hasActiveRange
							? "border-primary bg-secondary text-primary"
							: "border-border bg-card text-foreground hover:bg-secondary",
					)}>
					<Calendar className="size-4 shrink-0" aria-hidden="true" />
					<span className="whitespace-nowrap">
						{formatTriggerLabel(urlFrom, urlTo, placeholder)}
					</span>
				</PopoverTrigger>

				<PopoverContent
					align="end"
					className="w-80 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-lg">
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
								className="cursor-pointer rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-secondary hover:text-primary">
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
							className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-secondary">
							<ChevronLeft className="size-4" aria-hidden="true" />
						</button>
						<span className="text-sm font-semibold">
							{MONTH_FORMATTER.format(new Date(viewYear, viewMonth, 1))}
						</span>
						<button
							type="button"
							onClick={goNextMonth}
							aria-label="Next month"
							className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-secondary">
							<ChevronRight className="size-4" aria-hidden="true" />
						</button>
					</div>

					{/* Weekday header */}
					<div className="grid grid-cols-7 gap-1 text-center">
						{WEEKDAYS.map((day) => (
							<span
								key={day}
								className="py-1 text-[11px] font-medium text-muted-foreground">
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
										"inline-flex size-8 cursor-pointer items-center justify-center rounded-md font-mono text-xs tabular-nums transition-colors",
										isStart || isEnd
											? "bg-primary font-semibold text-primary-foreground"
											: isInRange
												? "bg-secondary text-primary"
												: "hover:bg-secondary",
										isToday && !isStart && !isEnd && "ring-1 ring-primary",
									)}>
									{cell.day}
								</button>
							);
						})}
					</div>

					{/* Footer actions */}
					<div className="flex items-center justify-between gap-2 border-t border-border pt-3">
						<button
							type="button"
							onClick={handleClear}
							className="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
							Clear
						</button>
						<button
							type="button"
							onClick={handleApply}
							disabled={!draftStart}
							className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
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
					className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground">
					<X className="size-3.5" aria-hidden="true" />
				</button>
			)}
		</div>
	);
}

export default UrlDateRangePicker;
