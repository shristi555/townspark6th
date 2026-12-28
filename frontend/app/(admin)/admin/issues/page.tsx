import { getServerUser } from "@auth/server_side_service";
import type { SearchFilterProps } from "@utils/url-helper";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminIssuesFilterTabs } from "@/components/admin/admin-issues-filter-tabs";
import { AdminIssuesList } from "@/components/admin/admin-issues-list";
import { AdminIssuesPagination } from "@/components/admin/admin-issues-pagination";
import { type AdminIssuesQuery, parseAdminIssuesQuery } from "@/components/admin/admin-issues-url";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchDeletedIssues, searchIssues } from "@/lib/services/issue-service";

export const metadata: Metadata = {
	title: "Issues — Townspark Admin",
	description: "Manage active civic issues, update statuses, and audit soft-deleted reports.",
};

function AdminIssuesListSkeleton() {
	return (
		<div className="overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
			<div className="divide-y divide-border">
				{Array.from({ length: 5 }).map((_, index) => (
					<div
						key={index}
						className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,1.1fr)_auto] lg:items-center lg:gap-4">
						<div className="flex flex-col gap-2">
							<Skeleton className="h-4 w-56 max-w-full" />
							<Skeleton className="h-4 w-20 rounded-full" />
						</div>
						<Skeleton className="h-5 w-20 rounded-full" />
						<div className="flex items-center gap-2">
							<Skeleton className="size-7 rounded-full" />
							<Skeleton className="h-3.5 w-24" />
						</div>
						<div className="flex items-center justify-end gap-2">
							<Skeleton className="h-8 w-20 rounded-lg" />
							<Skeleton className="h-8 w-20 rounded-lg" />
							<Skeleton className="size-8 rounded-lg" />
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

async function AdminIssuesContent({ query }: { query: AdminIssuesQuery }) {
	const [user, result] = await Promise.all([
		getServerUser(),
		query.view === "deleted"
			? fetchDeletedIssues({ page: query.page, limit: query.limit })
			: searchIssues({
					page: query.page,
					limit: query.limit,
					status: query.status,
				}),
	]);

	return (
		<div className="flex flex-col gap-4">
			<AdminIssuesList
				items={result.data}
				view={query.view}
				activeStatus={query.status}
				user={user}
			/>
			<AdminIssuesPagination meta={result.meta} currentQuery={query} />
		</div>
	);
}

export default async function AdminIssuesPage({ searchParams }: SearchFilterProps) {
	const resolvedSearchParams = await searchParams;
	const query = parseAdminIssuesQuery(resolvedSearchParams);

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				backHref="/admin"
				backLabel="Back to Dashboard"
				title="Issues"
				description="Manage active civic issues, update their resolution status, or review soft-deleted reports."
			/>

			<AdminIssuesFilterTabs currentQuery={query} />

			<Suspense key={JSON.stringify(query)} fallback={<AdminIssuesListSkeleton />}>
				<AdminIssuesContent query={query} />
			</Suspense>
		</div>
	);
}
