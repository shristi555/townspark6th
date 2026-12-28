import { Calendar, Eye, Tags } from "lucide-react";
import Link from "next/link";

import { DeleteCategoryDialogButton } from "@/components/admin/delete-category-dialog-button";
import { EditCategoryDialogButton } from "@/components/admin/edit-category-dialog-button";

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

export interface AdminCategoryRowProps {
	category: IssueCategory;
}

export function AdminCategoryRow({ category }: AdminCategoryRowProps) {
	const createdDate = new Date(category.createdAt);

	return (
		<li className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-muted/30 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:px-5">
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
					<time dateTime={createdDate.toISOString()}>{DATE_FMT.format(createdDate)}</time>
				</span>
			</div>

			<div className="flex flex-wrap items-center justify-end gap-2">
				<Link
					href={`/admin/categories/${category.id}`}
					aria-label={`View issues in ${category.name}`}
					className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
					<Eye className="size-3.5" aria-hidden="true" />
					<span>View Issues</span>
				</Link>
				<EditCategoryDialogButton
					categoryId={category.id}
					currentName={category.name}
					size="sm"
				/>
				<DeleteCategoryDialogButton
					categoryId={category.id}
					categoryName={category.name}
					size="sm"
				/>
			</div>
		</li>
	);
}
