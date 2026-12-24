import type { SearchFilterProps } from "@utils/url-helper";
import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { IssueCategoryBar, IssueCategoryBarSkeleton } from "@/components/issues/issue-category-bar";
import { IssueFeedSection, IssueFeedSkeleton } from "@/components/issues/issue-feed-section";
import type { FilterDefaults } from "@/components/search/search-url";
import SearchView from "@/components/search/search-view";
import {
	issueOrderByOptions,
	issuesSearchFieldOptions,
	normalizeIssueSearchFilters,
} from "@/lib/services/issue-service";

const ISSUE_SEARCH_DEFAULTS: FilterDefaults = {
	searchField: issuesSearchFieldOptions[0],
	SortField: "creation_time",
	orderByDirection: "ascending",
	limit: 20,
};

export default async function Home({ searchParams }: SearchFilterProps) {
	const filters = await normalizeIssueSearchFilters(searchParams);

	return (
		<div className="flex flex-col gap-6">
			{/* Page Header */}
			<header className="flex flex-wrap items-center justify-between gap-4">
				<div className="flex flex-col gap-1">
					<h1 className="text-2xl font-bold tracking-tight text-foreground">
						Community Issue Feed
					</h1>
					<p className="text-sm text-muted-foreground">
						Browse, search, and track civic issues reported across your locality.
					</p>
				</div>

				<Link
					href="/report-issue"
					className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
					<Plus className="size-4" aria-hidden="true" />
					<span>Report Issue</span>
				</Link>
			</header>

			{/* Category Filter Strip */}
			<Suspense fallback={<IssueCategoryBarSkeleton />}>
				<IssueCategoryBar />
			</Suspense>

			<SearchView
				basePath="/"
				currentFilters={filters}
				searchFieldOptions={issuesSearchFieldOptions}
				orderByOptions={issueOrderByOptions}
				defaults={ISSUE_SEARCH_DEFAULTS}
				searchPlaceholder="Search issues..."
				fallback={<IssueFeedSkeleton />}>
				<IssueFeedSection filters={filters} defaults={ISSUE_SEARCH_DEFAULTS} />
			</SearchView>
		</div>
	);
}
