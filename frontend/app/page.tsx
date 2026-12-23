import { getServerUser } from "@auth/server_side_service";
import type { SearchFilterProps } from "@utils/url-helper";
import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { LoginButton, LogoutButton } from "@/components/auth";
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
	const [user, filters] = await Promise.all([
		getServerUser(),
		normalizeIssueSearchFilters(searchParams),
	]);

	return (
		<div className="min-h-screen w-full pt-12">
			<div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pb-6 sm:px-6 lg:px-8">
				{/* Page Header */}
				<header className="flex flex-wrap items-center justify-between gap-4">
					<div className="flex flex-col gap-1">
						<h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
							Community Issue Feed
						</h1>
						<p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
							Browse, search, and track civic issues reported across your locality.
						</p>
					</div>

					<div className="flex items-center gap-2.5">
						<Link
							href="/report-issue"
							className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-light-primary px-4 font-label text-label-sm text-light-on-primary transition-opacity hover:opacity-90 dark:bg-dark-primary dark:text-dark-on-primary">
							<Plus className="size-4" aria-hidden="true" />
							<span>Report Issue</span>
						</Link>
						{user.isLoggedIn() ? <LogoutButton /> : <LoginButton />}
					</div>
				</header>

				{/* Category Filter Strip */}
				<Suspense fallback={<IssueCategoryBarSkeleton />}>
					<IssueCategoryBar />
				</Suspense>
			</div>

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
