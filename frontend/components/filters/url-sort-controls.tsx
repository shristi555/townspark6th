"use client";

import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import { useMemo } from "react";

import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { useUrlFilters } from "./use-url-filters";

export interface SortOption {
	value: string;
	label: string;
}

export interface UrlSortControlsProps {
	options: readonly SortOption[];
	fieldParam?: string;
	directionParam?: string;
	placeholder?: string;
	className?: string;
}

const DEFAULT_SENTINEL = "__default__";

export function UrlSortControls({
	options,
	fieldParam = "SortField",
	directionParam = "orderByDirection",
	placeholder = "Sort by",
	className,
}: UrlSortControlsProps) {
	const { searchParams, updateParams } = useUrlFilters();

	const currentField = searchParams.get(fieldParam) ?? "";
	const currentDirection = searchParams.get(directionParam) ?? "";
	const isDescending = currentDirection === "descending";

	const labelByValue = useMemo(() => {
		const map = new Map<string, string>();
		for (const opt of options) {
			map.set(opt.value, opt.label);
		}
		return map;
	}, [options]);

	const handleFieldChange = (next: string | null) => {
		if (!next || next === DEFAULT_SENTINEL) {
			updateParams({ [fieldParam]: null, [directionParam]: null });
			return;
		}
		updateParams({ [fieldParam]: next });
	};

	const handleToggleDirection = () => {
		const nextDirection = isDescending ? "ascending" : "descending";
		updateParams({ [directionParam]: nextDirection });
	};

	return (
		<div className={cn("flex items-center gap-2", className)}>
			<Select value={currentField || DEFAULT_SENTINEL} onValueChange={handleFieldChange}>
				<SelectTrigger
					aria-label={placeholder}
					className="h-10 min-w-[150px] rounded-lg border-border bg-card text-foreground">
					<SelectValue placeholder={placeholder}>
						{currentField
							? (labelByValue.get(currentField) ?? placeholder)
							: placeholder}
					</SelectValue>
				</SelectTrigger>

				<SelectContent className="border border-border bg-card text-card-foreground">
					<SelectItem value={DEFAULT_SENTINEL}>Default order</SelectItem>
					{options.map((opt) => (
						<SelectItem key={opt.value} value={opt.value}>
							{opt.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			<button
				type="button"
				onClick={handleToggleDirection}
				aria-label={
					isDescending
						? "Sort descending (switch to ascending)"
						: "Sort ascending (switch to descending)"
				}
				title={isDescending ? "Descending" : "Ascending"}
				className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
				{isDescending ? (
					<>
						<ArrowDownWideNarrow className="size-4" aria-hidden="true" />
						<span className="hidden sm:inline">Desc</span>
					</>
				) : (
					<>
						<ArrowUpNarrowWide className="size-4" aria-hidden="true" />
						<span className="hidden sm:inline">Asc</span>
					</>
				)}
			</button>
		</div>
	);
}

export default UrlSortControls;
