import { Plus, Tags } from "lucide-react";
import Link from "next/link";

import { AdminCategoryRow } from "@/components/admin/admin-category-row";

export interface AdminCategoriesListProps {
	items: IssueCategory[];
}

export function AdminCategoriesList({ items }: AdminCategoriesListProps) {
	if (items.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card px-6 py-12 text-center shadow-(--shadow-card)">
				<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
					<Tags className="size-6" aria-hidden="true" />
				</div>
				<div className="flex flex-col gap-1">
					<h2 className="text-base font-semibold text-foreground">No categories yet</h2>
					<p className="max-w-md text-sm text-muted-foreground">
						Create your first civic issue category so citizens can classify reports
						accurately.
					</p>
				</div>
				<Link
					href="/admin/categories/create"
					className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
					<Plus className="size-4" aria-hidden="true" />
					<span>Create Category</span>
				</Link>
			</div>
		);
	}

	return (
		<div className="overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
			<div className="hidden border-b border-border bg-muted/40 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
				<span>Category</span>
				<span>Created</span>
				<span className="text-right">Actions</span>
			</div>

			<ul className="divide-y divide-border">
				{items.map((category) => (
					<AdminCategoryRow key={category.id} category={category} />
				))}
			</ul>
		</div>
	);
}
