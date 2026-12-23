"use client";

import { RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";

import { useUrlFilters } from "./use-url-filters";

export interface ClearFiltersButtonProps {
	filterKeys: readonly string[];
	label?: string;
	className?: string;
}

export function ClearFiltersButton({
	filterKeys,
	label = "Clear filters",
	className,
}: ClearFiltersButtonProps) {
	const { searchParams, clearParams } = useUrlFilters();

	const hasAnyActive = filterKeys.some((key) => {
		const val = searchParams.get(key);
		return val !== null && val.trim() !== "";
	});

	if (!hasAnyActive) return null;

	return (
		<button
			type="button"
			onClick={() => clearParams(filterKeys)}
			className={cn(
				"inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-light-outline bg-light-surface-container px-3 font-label text-label-sm text-light-on-surface-variant transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive dark:border-dark-outline dark:bg-dark-surface-container dark:text-dark-on-surface-variant cursor-pointer",
				className,
			)}>
			<RotateCcw className="size-3.5" aria-hidden="true" />
			<span>{label}</span>
		</button>
	);
}

export default ClearFiltersButton;
