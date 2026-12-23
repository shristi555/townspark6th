import { Suspense } from "react";

import { type SearchBarProps, SearchBar } from "./search-bar";
import { SearchPagination } from "./search-pagination";
import { buildSearchHref } from "./search-url";

export interface SearchViewProps extends SearchBarProps {
	basePath: string;
	children: React.ReactNode;
	pagination?: PaginationMeta;
	limitPresets?: readonly number[];
	fallback?: React.ReactNode;
}

function DefaultFallback() {
	return (
		<div
			role="status"
			aria-label="Loading search results"
			className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{Array.from({ length: 6 }).map((_, i) => (
				<div
					key={i}
					className="h-36 animate-pulse rounded-xl border border-border/40 bg-muted/50"
				/>
			))}
		</div>
	);
}

export default function SearchView({
	basePath,
	children,
	pagination,
	limitPresets,
	fallback,
	...searchBarProps
}: SearchViewProps) {
	const suspenseKey = buildSearchHref(
		"",
		searchBarProps.currentFilters,
		{},
		searchBarProps.defaults,
	);

	return (
		<main className="relative z-10 mx-auto min-h-screen max-w-7xl rounded-t-[3rem] border-t border-border/40 bg-background/98 px-4 py-12 shadow-[0_-20px_40px_rgba(0,0,0,0.05)] sm:px-6 lg:px-8">
			<div className="flex w-full flex-col gap-8">
				<SearchBar {...searchBarProps} />

				<section aria-label="Search results" className="min-h-[240px]">
					<Suspense key={suspenseKey} fallback={fallback ?? <DefaultFallback />}>
						{children}
					</Suspense>
				</section>

				{pagination && (
					<SearchPagination
						meta={pagination}
						basePath={basePath}
						currentFilters={searchBarProps.currentFilters}
						defaults={searchBarProps.defaults}
						limitPresets={limitPresets}
					/>
				)}
			</div>
		</main>
	);
}
