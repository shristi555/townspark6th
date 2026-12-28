import type { SearchFilterProps } from "@utils/url-helper";
import { Plus } from "lucide-react";
import Link from "next/link";

import { IssueResultTab } from "@/components/issues/issue-feed-section";
import { SearchNotFound } from "@/components/search/search-not-found";
import type { FilterDefaults } from "@/components/search/search-url";
import SearchView from "@/components/search/search-view";
import {
	issueOrderByOptions,
	issuesSearchFieldOptions,
	normalizeIssueSearchFilters,
	searchIssues,
} from "@/lib/services/issue-service";

const ISSUE_SEARCH_DEFAULTS: FilterDefaults = {
	searchField: issuesSearchFieldOptions[0],
	SortField: "creation_time",
	orderByDirection: "ascending",
	limit: 20,
};

export interface IssueFeedViewProps {
	searchParams: SearchFilterProps["searchParams"];
	basePath?: string;
}

export async function IssueFeedView({ searchParams, basePath = "/" }: IssueFeedViewProps) {
	const filters = await normalizeIssueSearchFilters(searchParams);
	const data = await searchIssues(filters);

	return (
		<div className="flex flex-col gap-6">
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

			<SearchView
				basePath={basePath}
				currentFilters={filters}
				searchFieldOptions={issuesSearchFieldOptions}
				orderByOptions={issueOrderByOptions}
				defaults={ISSUE_SEARCH_DEFAULTS}
				pagination={data.meta}
				title="Explore Issues"
				subtitle="Browse and see available issues"
				searchPlaceholder="Search issues...">
				<IssueResult filters={filters} />
			</SearchView>
		</div>
	);
}

async function IssueResult({ filters }: { filters: IssueSearchFilter }) {
	const data = await searchIssues(filters);

	if (data.data.length < 1) {
		return (
			<SearchNotFound
				isError={false}
				message="No Issues found"
				description="No Issues found with the given search. Try exploring other Issues."
			/>
		);
	}

	return <IssueResultTab issues={data.data} />;
}
