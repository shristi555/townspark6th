import type { SearchFilterProps } from "@utils/url-helper";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AdminCategoriesList } from "@/components/admin/admin-categories-list";
import { AdminCategoriesPagination } from "@/components/admin/admin-categories-pagination";
import {
	type AdminCategoriesQuery,
	parseAdminCategoriesQuery,
} from "@/components/admin/admin-categories-url";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { searchCategories } from "@/lib/services/categories-service";

export const metadata: Metadata = {
	title: "Categories — Townspark Admin",
	description: "Browse civic issue categories, inspect category issue lists, and add new ones.",
};

function AdminCategoriesListSkeleton() {
	return (
		<div className="overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
			<div className="divide-y divide-border">
				{Array.from({ length: 5 }).map((_, index) => (
					<div
						key={index}
						className="flex flex-col gap-3 px-4 py-4 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:px-5">
						<div className="flex items-center gap-3">
							<Skeleton className="size-9 rounded-lg" />
							<Skeleton className="h-4 w-44 max-w-full" />
						</div>
						<Skeleton className="h-3.5 w-24" />
						<Skeleton className="h-8 w-28 rounded-lg" />
					</div>
				))}
			</div>
		</div>
	);
}

async function AdminCategoriesContent({ query }: { query: AdminCategoriesQuery }) {
	const result = await searchCategories({
		page: query.page,
		limit: query.limit,
	});

	return (
		<div className="flex flex-col gap-4">
			<AdminCategoriesList items={result.data} />
			<AdminCategoriesPagination meta={result.meta} currentQuery={query} />
		</div>
	);
}

export default async function AdminCategoriesPage({ searchParams }: SearchFilterProps) {
	const resolvedSearchParams = await searchParams;
	const query = parseAdminCategoriesQuery(resolvedSearchParams);

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				backHref="/admin"
				backLabel="Back to Dashboard"
				title="Categories"
				description="Manage civic issue categories and drill into all reported issues per category."
				actions={
					<Link
						href="/admin/categories/create"
						className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
						<Plus className="size-4" aria-hidden="true" />
						<span>Create Category</span>
					</Link>
				}
			/>

			<Suspense key={JSON.stringify(query)} fallback={<AdminCategoriesListSkeleton />}>
				<AdminCategoriesContent query={query} />
			</Suspense>
		</div>
	);
}
