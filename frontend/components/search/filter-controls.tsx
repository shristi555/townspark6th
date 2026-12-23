"use client";

import { RotateCcw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { BaseSelect } from "../inputs/select-input/base-select";
import { type FilterDefaults, buildNextSearchUrl, toFilterString } from "./search-url";

const DIRECTION_MAP = {
	Ascending: "ascending",
	Descending: "descending",
} as const;

interface FilterControlsProps {
	currentFilters: BaseSearchFilter;
	defaults: FilterDefaults;
	searchFieldMap: Readonly<Record<string, string>>;
	orderByMap: Readonly<Record<string, string>>;
	hasActiveFilters: boolean;
}

export function FilterControls({
	currentFilters,
	defaults,
	searchFieldMap,
	orderByMap,
	hasActiveFilters,
}: FilterControlsProps) {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [isPending, startTransition] = useTransition();

	const currentQueryString = searchParams.toString();
	const searchFieldCount = Object.keys(searchFieldMap).length;
	const orderByCount = Object.keys(orderByMap).length;

	const applyUpdate = (updates: Partial<BaseSearchFilter>) => {
		const nextUrl = buildNextSearchUrl(pathname, currentQueryString, updates, defaults);
		if (!nextUrl) return;

		startTransition(() => {
			router.replace(nextUrl, { scroll: false });
		});
	};

	const handleReset = (event: React.MouseEvent<HTMLButtonElement>) => {
		event.currentTarget.closest("details")?.removeAttribute("open");
		applyUpdate({
			searchQuery: undefined,
			searchField: undefined,
			SortField: undefined,
			orderByDirection: undefined,
		});
	};

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between border-b border-border/60 pb-3">
				<h2 className="text-sm font-semibold text-foreground">Filters</h2>
				{hasActiveFilters && (
					<button
						type="button"
						onClick={handleReset}
						disabled={isPending}
						className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-destructive disabled:opacity-50">
						<RotateCcw className="size-3" />
						Reset all
					</button>
				)}
			</div>

			<div className="flex flex-col gap-3">
				{searchFieldCount > 1 && (
					<BaseSelect
						name="searchField"
						label="Search in"
						selectMap={searchFieldMap}
						value={toFilterString(currentFilters.searchField ?? defaults.searchField)}
						disabled={isPending}
						showSearchBar={searchFieldCount > 8}
						onValueChange={(searchField) => applyUpdate({ searchField })}
					/>
				)}

				{orderByCount > 0 && (
					<BaseSelect
						name="SortField"
						label="Sort by"
						selectMap={orderByMap}
						value={toFilterString(currentFilters.SortField ?? defaults.SortField)}
						disabled={isPending}
						showSearchBar={orderByCount > 8}
						onValueChange={(SortField) => applyUpdate({ SortField })}
					/>
				)}

				<BaseSelect
					name="orderByDirection"
					label="Direction"
					selectMap={DIRECTION_MAP}
					value={
						currentFilters.orderByDirection ?? defaults.orderByDirection ?? "ascending"
					}
					disabled={isPending}
					onValueChange={(orderByDirection) => applyUpdate({ orderByDirection })}
				/>
			</div>
		</div>
	);
}
