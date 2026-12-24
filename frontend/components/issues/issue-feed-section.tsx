import { IssueCard } from "@/components/issues/issue-card";
import ResponsiveGrid from "@/components/responsive-grid";
import { SearchNotFound } from "@/components/search/search-not-found";
import { SearchPagination } from "@/components/search/search-pagination";
import type { FilterDefaults } from "@/components/search/search-url";
import { Skeleton } from "@/components/ui/skeleton";
import { searchIssues } from "@/lib/services/issue-service";

export interface IssueFeedSectionProps {
	filters: IssueSearchFilter;
	defaults?: FilterDefaults;
}

export async function IssueFeedSection({ filters, defaults }: IssueFeedSectionProps) {
	const { data: issues, meta } = await searchIssues(filters);

	const hasActiveFilters = Boolean(
		filters.searchQuery ||
		filters.searchField ||
		filters.SortField ||
		filters.orderByDirection ||
		filters.category,
	);

	if (issues.length === 0) {
		return (
			<SearchNotFound
				message={hasActiveFilters ? "No matching issues found" : "No issues reported yet"}
				description={
					hasActiveFilters
						? "Try adjusting your search or filters."
						: "Be the first to report a civic issue in your neighborhood."
				}
				resetHref={hasActiveFilters ? "/" : undefined}
			/>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			<ResponsiveGrid className="gap-5">
				{issues.map((issue) => (
					<IssueCard key={issue.id} issue={issue} />
				))}
			</ResponsiveGrid>

			<SearchPagination
				meta={meta}
				basePath="/"
				currentFilters={filters}
				defaults={defaults}
			/>
		</div>
	);
}

export function IssueFeedSkeleton() {
	return (
		<ResponsiveGrid className="gap-5">
			{Array.from({ length: 6 }, (_, i) => (
				<div
					key={i}
					className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
					<div className="flex items-center justify-between">
						<Skeleton className="h-5 w-20 rounded-full bg-muted" />
						<Skeleton className="h-5 w-16 rounded-full bg-muted" />
					</div>
					<Skeleton className="aspect-[16/11] w-full rounded-lg bg-muted" />
					<div className="flex flex-col gap-2">
						<Skeleton className="h-5 w-3/4 bg-muted" />
						<Skeleton className="h-4 w-full bg-muted" />
					</div>
					<div className="flex items-center justify-between border-t border-border pt-3">
						<Skeleton className="h-6 w-28 bg-muted" />
						<Skeleton className="h-8 w-24 rounded-full bg-muted" />
					</div>
				</div>
			))}
		</ResponsiveGrid>
	);
}
