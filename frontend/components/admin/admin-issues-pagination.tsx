import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import { type AdminIssuesQuery, buildAdminIssuesHref } from "./admin-issues-url";

export interface AdminIssuesPaginationProps {
	meta: PaginationMeta;
	currentQuery: AdminIssuesQuery;
	className?: string;
}

export function AdminIssuesPagination({
	meta,
	currentQuery,
	className,
}: AdminIssuesPaginationProps) {
	if (meta.totalPages <= 1 && !meta.hasPreviousPage && !meta.hasNextPage) {
		return null;
	}

	const prevPage = Math.min(meta.totalPages, Math.max(1, meta.page - 1));
	const nextPage = Math.min(meta.totalPages, meta.page + 1);

	const buttonBase =
		"inline-flex h-10 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
	const enabledCls = "border-border bg-card text-foreground hover:bg-secondary";
	const disabledCls = "pointer-events-none border-border/60 bg-card/50 text-metadata opacity-60";

	return (
		<nav
			aria-label="Pagination"
			className={cn("flex items-center justify-center gap-3 pt-2", className)}>
			{meta.hasPreviousPage ? (
				<Link
					href={buildAdminIssuesHref(currentQuery, { page: prevPage })}
					className={cn(buttonBase, enabledCls)}>
					<ChevronLeft className="size-4" aria-hidden="true" />
					<span>Previous</span>
				</Link>
			) : (
				<span aria-disabled="true" className={cn(buttonBase, disabledCls)}>
					<ChevronLeft className="size-4" aria-hidden="true" />
					<span>Previous</span>
				</span>
			)}

			<span className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
				Page {meta.page} of {meta.totalPages}
			</span>

			{meta.hasNextPage ? (
				<Link
					href={buildAdminIssuesHref(currentQuery, { page: nextPage })}
					className={cn(buttonBase, enabledCls)}>
					<span>Next</span>
					<ChevronRight className="size-4" aria-hidden="true" />
				</Link>
			) : (
				<span aria-disabled="true" className={cn(buttonBase, disabledCls)}>
					<span>Next</span>
					<ChevronRight className="size-4" aria-hidden="true" />
				</span>
			)}
		</nav>
	);
}
