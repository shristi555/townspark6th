"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import { useUrlFilters } from "./use-url-filters";

export interface UrlPaginationProps {
	meta: PaginationMeta;
	pageParam?: string;
	className?: string;
}

export function UrlPagination({ meta, pageParam = "page", className }: UrlPaginationProps) {
	const { buildHref } = useUrlFilters();

	if (meta.totalPages <= 1 && !meta.hasPreviousPage && !meta.hasNextPage) {
		return null;
	}

	const prevPage = Math.max(1, meta.page - 1);
	const nextPage = Math.min(meta.totalPages, meta.page + 1);

	const buttonBase =
		"inline-flex h-10 items-center gap-1.5 rounded-lg border px-3.5 font-label text-label-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary";
	const enabledCls =
		"border-light-outline bg-light-surface-container text-light-on-surface hover:bg-light-secondary-container dark:border-dark-outline dark:bg-dark-surface-container dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high";
	const disabledCls =
		"pointer-events-none border-light-outline/60 bg-light-surface-container/50 text-light-metadata opacity-60 dark:border-dark-outline/60 dark:bg-dark-surface-container/50 dark:text-dark-metadata";

	return (
		<nav
			aria-label="Pagination"
			className={cn("flex items-center justify-center gap-3 pt-4", className)}>
			{meta.hasPreviousPage ? (
				<Link
					href={buildHref({ [pageParam]: String(prevPage) })}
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

			<span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
				Page {meta.page} of {meta.totalPages}
			</span>

			{meta.hasNextPage ? (
				<Link
					href={buildHref({ [pageParam]: String(nextPage) })}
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

export default UrlPagination;
