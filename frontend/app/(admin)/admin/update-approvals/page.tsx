import type { SearchFilterProps } from "@utils/url-helper";
import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { UpdateApprovalsFilterTabs } from "@/components/admin/update-approvals-filter-tabs";
import { UpdateApprovalsList } from "@/components/admin/update-approvals-list";
import { UpdateApprovalsPagination } from "@/components/admin/update-approvals-pagination";
import { getEffectiveReview } from "@/components/admin/update-approvals-url";
import { Skeleton } from "@/components/ui/skeleton";
import {
	fetchAdminUpdateApprovals,
	normalizeAdminUpdateApprovalQuery,
} from "@/lib/services/admin-service";

export const metadata: Metadata = {
	title: "Update Approvals — Townspark Admin",
	description: "Review, inspect, and moderate submitted civic issue progress updates.",
};

function UpdateApprovalsListSkeleton() {
	return (
		<div className="flex flex-col gap-4">
			<div className="overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
				<div className="divide-y divide-border">
					{Array.from({ length: 5 }).map((_, index) => (
						<div
							key={index}
							className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-4">
							<div className="flex flex-col gap-2">
								<Skeleton className="h-4 w-56 max-w-full" />
								<div className="flex items-center gap-2">
									<Skeleton className="h-3.5 w-40" />
									<Skeleton className="h-4 w-16 rounded-full" />
								</div>
							</div>
							<div className="flex items-center gap-2">
								<Skeleton className="h-5 w-20 rounded-full" />
								<Skeleton className="h-5 w-20 rounded-full" />
							</div>
							<Skeleton className="h-5 w-24 rounded-full" />
							<div className="flex items-center gap-2">
								<Skeleton className="size-7 rounded-full" />
								<Skeleton className="h-3.5 w-24" />
							</div>
							<Skeleton className="size-9 rounded-lg" />
						</div>
					))}
				</div>
			</div>
		</div>
	);
}

async function UpdateApprovalsContent({ query }: { query: AdminUpdateApprovalQuery }) {
	const result = await fetchAdminUpdateApprovals(query);
	const activeReview = getEffectiveReview(query.review);

	return (
		<div className="flex flex-col gap-4">
			<UpdateApprovalsList items={result.data} activeReview={activeReview} />
			<UpdateApprovalsPagination meta={result.meta} currentQuery={query} />
		</div>
	);
}

export default async function AdminUpdateApprovalsPage({ searchParams }: SearchFilterProps) {
	const query = await normalizeAdminUpdateApprovalQuery(searchParams);

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				backHref="/admin"
				backLabel="Back to Dashboard"
				title="Update Approvals"
				description="Inspect community progress update requests and open each submission to approve or reject."
			/>

			<UpdateApprovalsFilterTabs currentQuery={query} />

			<Suspense key={JSON.stringify(query)} fallback={<UpdateApprovalsListSkeleton />}>
				<UpdateApprovalsContent query={query} />
			</Suspense>
		</div>
	);
}
