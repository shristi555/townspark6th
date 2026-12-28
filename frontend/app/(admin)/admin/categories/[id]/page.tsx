import { getServerUser } from "@auth/server_side_service";
import type { SearchParamsInput } from "@utils/url-helper";
import type { Metadata } from "next";

import { AdminCategoriesPagination } from "@/components/admin/admin-categories-pagination";
import { parseAdminCategoryIssuesQuery } from "@/components/admin/admin-categories-url";
import { AdminCategoryStatsStrip } from "@/components/admin/admin-category-stats-strip";
import { AdminIssuesList } from "@/components/admin/admin-issues-list";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DeleteCategoryDialogButton } from "@/components/admin/delete-category-dialog-button";
import { EditCategoryDialogButton } from "@/components/admin/edit-category-dialog-button";
import { fetchCategoriesById } from "@/lib/services/categories-service";
import { searchIssues } from "@/lib/services/issue-service";

interface AdminCategoryDetailPageProps {
	params: Promise<{ id: string }>;
	searchParams: SearchParamsInput;
}

export async function generateMetadata({
	params,
}: AdminCategoryDetailPageProps): Promise<Metadata> {
	const { id } = await params;
	const category = await fetchCategoriesById(id);

	return {
		title: `${category.name} — Categories — Townspark Admin`,
		description: `Review active civic issues reported under ${category.name}.`,
	};
}

export default async function AdminCategoryDetailPage({
	params,
	searchParams,
}: AdminCategoryDetailPageProps) {
	const [{ id }, resolvedSearchParams] = await Promise.all([params, searchParams]);
	const query = parseAdminCategoryIssuesQuery(resolvedSearchParams);

	const [category, issuesResult, user] = await Promise.all([
		fetchCategoriesById(id),
		searchIssues({
			page: query.page,
			limit: query.limit,
			categoryId: id,
		}),
		getServerUser(),
	]);

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				backHref="/admin/categories"
				backLabel="Back to Categories"
				title={category.name}
				description="Active civic issues and summary metrics for this category."
				actions={
					<div className="flex flex-wrap items-center gap-2">
						<EditCategoryDialogButton
							categoryId={category.id}
							currentName={category.name}
						/>
						<DeleteCategoryDialogButton
							categoryId={category.id}
							categoryName={category.name}
							redirectTo="/admin/categories"
						/>
					</div>
				}
			/>

			<AdminCategoryStatsStrip category={category} />

			<section aria-labelledby="category-issues-heading" className="flex flex-col gap-4">
				<div className="flex items-center justify-between gap-2">
					<h2
						id="category-issues-heading"
						className="text-base font-semibold text-foreground">
						Issues in {category.name}
					</h2>
					<span className="font-mono text-xs text-muted-foreground tabular-nums">
						{issuesResult.meta.totalItems} total
					</span>
				</div>

				<AdminIssuesList items={issuesResult.data} view="active" user={user} />
				<AdminCategoriesPagination
					meta={issuesResult.meta}
					currentQuery={query}
					categoryId={id}
				/>
			</section>
		</div>
	);
}
