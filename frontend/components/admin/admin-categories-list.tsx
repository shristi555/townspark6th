import { Calendar, Eye, Plus, Tags } from "lucide-react";
import Link from "next/link";

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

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
				<span className="text-right">Issues</span>
			</div>

			<ul className="divide-y divide-border">
				{items.map((category) => {
					const createdDate = new Date(category.createdAt);

					return (
						<li
							key={category.id}
							className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-muted/30 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:px-5">
							<div className="flex min-w-0 items-center gap-3">
								<span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
									<Tags className="size-4" aria-hidden="true" />
								</span>
								<Link
									href={`/admin/categories/${category.id}`}
									className="truncate text-sm font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:underline">
									{category.name}
								</Link>
							</div>

							<div className="flex items-center">
								<span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
									<Calendar className="size-3.5" aria-hidden="true" />
									<time dateTime={createdDate.toISOString()}>
										{DATE_FMT.format(createdDate)}
									</time>
								</span>
							</div>

							<div className="flex items-center justify-end">
								<Link
									href={`/admin/categories/${category.id}`}
									aria-label={`View issues in ${category.name}`}
									className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
									<Eye className="size-3.5" aria-hidden="true" />
									<span>View Issues</span>
								</Link>
							</div>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
