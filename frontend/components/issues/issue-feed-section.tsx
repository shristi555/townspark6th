import type { SearchPromise } from "@utils/url-helper";
import { FileSearch, Plus } from "lucide-react";
import Link from "next/link";

import { UrlPagination } from "@/components/filters/url-pagination";
import { IssueCard } from "@/components/issues/issue-card";
import ResponsiveGrid from "@/components/responsive-grid";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { normalizeIssueSearchFilters, searchIssues } from "@/lib/services/issue-service";

export interface IssueFeedSectionProps {
	searchParams: SearchPromise;
}

export async function IssueFeedSection({ searchParams }: IssueFeedSectionProps) {
	const filters = await normalizeIssueSearchFilters(searchParams);
	const { data: issues, meta } = await searchIssues(filters);

	const hasActiveFilters = Boolean(
		filters.searchQuery ||
			filters.category ||
			filters.SortField ||
			filters.orderByDirection ||
			filters.timeRange,
	);

	if (issues.length === 0) {
		return (
			<Empty className="rounded-xl border border-dashed border-light-outline bg-light-surface-container dark:border-dark-outline dark:bg-dark-surface-container">
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<FileSearch className="size-6" aria-hidden="true" />
					</EmptyMedia>
					<EmptyTitle>
						{hasActiveFilters ? "No matching issues found" : "No issues reported yet"}
					</EmptyTitle>
					<EmptyDescription>
						{hasActiveFilters
							? "Try adjusting your search query, category, or date range filters."
							: "Be the first to report a civic issue in your neighborhood."}
					</EmptyDescription>
				</EmptyHeader>
				<EmptyContent>
					{hasActiveFilters ? (
						<Link
							href="/"
							className="inline-flex h-10 items-center justify-center rounded-lg border border-light-outline bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition-colors hover:bg-light-secondary-container dark:border-dark-outline dark:bg-dark-surface dark:text-dark-on-surface">
							Clear all filters
						</Link>
					) : (
						<Link
							href="/report-issue"
							className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-light-primary px-4 font-label text-label-sm text-light-on-primary transition-opacity hover:opacity-90 dark:bg-dark-primary dark:text-dark-on-primary">
							<Plus className="size-4" aria-hidden="true" />
							<span>Report an Issue</span>
						</Link>
					)}
				</EmptyContent>
			</Empty>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			<ResponsiveGrid className="gap-5">
				{issues.map((issue) => (
					<IssueCard key={issue.id} issue={issue} />
				))}
			</ResponsiveGrid>

			<UrlPagination meta={meta} />
		</div>
	);
}

export function IssueFeedSkeleton() {
	return (
		<ResponsiveGrid className="gap-5">
			{Array.from({ length: 6 }, (_, i) => (
				<div
					key={i}
					className="flex flex-col gap-4 rounded-lg border border-light-outline bg-light-surface-container p-4 dark:border-dark-outline dark:bg-dark-surface-container">
					<div className="flex items-center justify-between">
						<Skeleton className="h-5 w-20 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high" />
						<Skeleton className="h-5 w-16 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high" />
					</div>
					<Skeleton className="aspect-[16/11] w-full rounded-DEFAULT bg-light-surface-container-high dark:bg-dark-surface-container-high" />
					<div className="flex flex-col gap-2">
						<Skeleton className="h-5 w-3/4 bg-light-surface-container-high dark:bg-dark-surface-container-high" />
						<Skeleton className="h-4 w-full bg-light-surface-container-high dark:bg-dark-surface-container-high" />
					</div>
					<div className="flex items-center justify-between border-t border-light-outline pt-3 dark:border-dark-outline">
						<Skeleton className="h-6 w-28 bg-light-surface-container-high dark:bg-dark-surface-container-high" />
						<Skeleton className="h-8 w-24 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high" />
					</div>
				</div>
			))}
		</ResponsiveGrid>
	);
}
