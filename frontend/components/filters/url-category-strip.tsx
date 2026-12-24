"use client";

import { cn } from "@/lib/utils";

import { useUrlFilters } from "./use-url-filters";

export interface CategoryStripItem {
	id: string;
	label: string;
	value: string;
}

export interface UrlCategoryStripProps {
	items: readonly CategoryStripItem[];
	paramName?: string;
	allLabel?: string;
	className?: string;
}

export function UrlCategoryStrip({
	items,
	paramName = "category",
	allLabel = "All",
	className,
}: UrlCategoryStripProps) {
	const { searchParams, updateParams } = useUrlFilters();
	const activeValue = searchParams.get(paramName) ?? "";

	const handleSelect = (value: string | null) => {
		if (!value || value === activeValue) {
			updateParams({ [paramName]: null });
			return;
		}
		updateParams({ [paramName]: value });
	};

	const baseChip =
		"shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer";
	const activeChip = "border-primary bg-primary text-primary-foreground";
	const inactiveChip =
		"border-border bg-card text-muted-foreground hover:border-primary/50 hover:bg-secondary hover:text-primary";

	return (
		<div
			role="tablist"
			aria-label="Filter by category"
			className={cn("flex items-center gap-2 overflow-x-auto no-scrollbar py-1", className)}>
			<button
				type="button"
				role="tab"
				aria-selected={activeValue === ""}
				onClick={() => handleSelect(null)}
				className={cn(baseChip, activeValue === "" ? activeChip : inactiveChip)}>
				{allLabel}
			</button>

			{items.map((item) => {
				const isActive = activeValue === item.value;
				return (
					<button
						key={item.id}
						type="button"
						role="tab"
						aria-selected={isActive}
						onClick={() => handleSelect(item.value)}
						className={cn(baseChip, isActive ? activeChip : inactiveChip)}>
						{item.label}
					</button>
				);
			})}
		</div>
	);
}

export default UrlCategoryStrip;
