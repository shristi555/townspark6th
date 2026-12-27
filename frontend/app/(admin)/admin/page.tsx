import { ArrowRight, ClipboardCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminStatsGrid } from "@/components/admin/admin-stats-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchAdminStats } from "@/lib/services/admin-service";

export const metadata: Metadata = {
	title: "Admin Dashboard — Townspark",
	description: "Monitor platform issue counts and moderate civic progress update requests.",
};

function AdminDashboardStatsSkeleton() {
	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{Array.from({ length: 5 }).map((_, index) => (
				<div
					key={index}
					className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
					<div className="flex items-start justify-between gap-4">
						<div className="flex flex-col gap-2">
							<Skeleton className="h-3.5 w-28" />
							<Skeleton className="h-8 w-16" />
						</div>
						<Skeleton className="size-11 rounded-full" />
					</div>
					<Skeleton className="h-3.5 w-36" />
				</div>
			))}
		</div>
	);
}

async function AdminDashboardStats() {
	const stats = await fetchAdminStats();

	return <AdminStatsGrid stats={stats} />;
}

export default function AdminDashboardPage() {
	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title="Admin Dashboard"
				description="Overview of civic issue reports and community progress updates awaiting moderation."
				actions={
					<Link
						href="/admin/update-approvals?review=pending"
						className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
						<ClipboardCheck className="size-4" aria-hidden="true" />
						<span>Review Pending Updates</span>
						<ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				}
			/>

			<Suspense fallback={<AdminDashboardStatsSkeleton />}>
				<AdminDashboardStats />
			</Suspense>

			<section
				aria-labelledby="admin-quick-links-heading"
				className="rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-col gap-1">
						<h2
							id="admin-quick-links-heading"
							className="text-base font-semibold text-foreground">
							Update Approval Queues
						</h2>
						<p className="text-sm text-muted-foreground">
							Jump directly to pending submissions or audit previously reviewed
							updates.
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						<Link
							href="/admin/update-approvals?review=pending"
							className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
							Pending
						</Link>
						<Link
							href="/admin/update-approvals?review=approved"
							className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
							Approved
						</Link>
						<Link
							href="/admin/update-approvals?review=rejected"
							className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
							Rejected
						</Link>
					</div>
				</div>
			</section>
		</div>
	);
}
