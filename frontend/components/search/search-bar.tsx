import { Filter } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import { FilterControls } from "./filter-controls";
import { SearchInput } from "./search-input";
import { type FilterDefaults, toFilterString } from "./search-url";

export interface SearchBarProps {
	currentFilters: BaseSearchFilter;
	searchFieldOptions?: readonly string[];
	orderByOptions?: readonly string[];
	defaults?: FilterDefaults;
	title?: string;
	subtitle?: string;
	searchPlaceholder?: string;
}

function toLabel(value: string): string {
	return value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (char) => char.toUpperCase());
}

function toSelectMap(options: readonly string[]): Record<string, string> {
	const map: Record<string, string> = {};
	for (const value of options) {
		map[toLabel(value)] = value;
	}
	return map;
}

export function SearchBar({
	currentFilters,
	searchFieldOptions = [],
	orderByOptions = [],
	defaults,
	title,
	subtitle,
	searchPlaceholder = "Search...",
}: SearchBarProps) {
	const resolvedDefaults: FilterDefaults = {
		searchField: defaults?.searchField ?? searchFieldOptions[0],
		SortField: defaults?.SortField ?? orderByOptions[0],
		orderByDirection: defaults?.orderByDirection ?? "ascending",
		limit: defaults?.limit,
	};

	const currentSearchField = toFilterString(currentFilters.searchField);
	const defaultSearchField = toFilterString(resolvedDefaults.searchField);
	const currentSortField = toFilterString(currentFilters.SortField);
	const defaultSortField = toFilterString(resolvedDefaults.SortField);

	const activeFilterCount =
		Number(Boolean(currentSearchField && currentSearchField !== defaultSearchField)) +
		Number(Boolean(currentSortField && currentSortField !== defaultSortField)) +
		Number(
			Boolean(
				currentFilters.orderByDirection &&
				currentFilters.orderByDirection !== resolvedDefaults.orderByDirection,
			),
		);

	return (
		<search className="flex w-full items-center gap-2">
			{(title || subtitle) && (
				<div className="mr-4 hidden md:block">
					{title && (
						<h1 className="font-display text-lg font-bold tracking-tight text-foreground">
							{title}
						</h1>
					)}
					{subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
				</div>
			)}

			<SearchInput
				initialQuery={currentFilters.searchQuery}
				placeholder={searchPlaceholder}
				preservedParams={{
					searchField: currentFilters.searchField,
					SortField: currentFilters.SortField,
					orderByDirection: currentFilters.orderByDirection,
					limit: String(currentFilters.limit),
				}}
			/>

			<details className="group relative">
				<summary
					aria-label="Filter and sort options"
					className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-md border border-border/80 bg-background px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground [&::-webkit-details-marker]:hidden group-open:before:fixed group-open:before:inset-0 group-open:before:z-40 group-open:before:content-['']">
					<Filter className="size-4 text-muted-foreground" />
					<span className="hidden sm:inline">Filters</span>
					{activeFilterCount > 0 && (
						<Badge
							variant="default"
							className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold leading-none">
							{activeFilterCount}
						</Badge>
					)}
				</summary>

				<div className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-md border border-border/80 bg-popover p-4 text-popover-foreground shadow-xl">
					<FilterControls
						currentFilters={currentFilters}
						defaults={resolvedDefaults}
						searchFieldMap={toSelectMap(searchFieldOptions)}
						orderByMap={toSelectMap(orderByOptions)}
						hasActiveFilters={
							activeFilterCount > 0 || Boolean(currentFilters.searchQuery)
						}
					/>
				</div>
			</details>
		</search>
	);
}
