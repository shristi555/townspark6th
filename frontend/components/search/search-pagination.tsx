import ChevronIcon from "@icons/cheveron";
import Link from "next/link";

import { type FilterDefaults, buildSearchHref } from "./search-url";

export interface SearchPaginationProps {
	meta: PaginationMeta;
	basePath: string;
	currentFilters: BaseSearchFilter;
	defaults?: FilterDefaults;
	limitPresets?: readonly number[];
	className?: string;
}

const DEFAULT_LIMIT_PRESETS = [20, 40] as const;

const PRESET_BASE = "px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors";
const PRESET_ACTIVE = `${PRESET_BASE} bg-background text-foreground shadow-sm`;
const PRESET_INACTIVE = `${PRESET_BASE} text-muted-foreground hover:text-foreground`;

const ARROW_BASE =
	"flex size-9 items-center justify-center rounded-xl border border-border/50 bg-background transition-colors";

export function SearchPagination({
	meta,
	basePath,
	currentFilters,
	defaults,
	limitPresets = DEFAULT_LIMIT_PRESETS,
	className = "",
}: SearchPaginationProps) {
	if (meta.totalItems === 0) return null;

	const { page, limit, totalPages, totalItems, hasPreviousPage, hasNextPage } = meta;
	const pagesLeft = Math.max(0, totalPages - page);
	const rangeStart = (page - 1) * limit + 1;
	const rangeEnd = Math.min(page * limit, totalItems);

	const prevHref = hasPreviousPage
		? buildSearchHref(basePath, currentFilters, { page: page - 1 }, defaults)
		: null;

	const nextHref = hasNextPage
		? buildSearchHref(basePath, currentFilters, { page: page + 1 }, defaults)
		: null;

	return (
		<nav
			aria-label="Pagination"
			className={`mt-4 flex flex-col items-center justify-between gap-4 border-t border-border/40 pt-6 text-sm sm:flex-row ${className}`}>
			{/* Status Summary */}
			<p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-muted-foreground select-none">
				<span className="font-medium text-foreground">
					Page <span className="font-semibold text-primary tabular-nums">{page}</span> of{" "}
					<span className="tabular-nums">{totalPages}</span>
				</span>
				<span aria-hidden="true" className="text-border">
					•
				</span>
				<span className="tabular-nums">
					{rangeStart}–{rangeEnd} of {totalItems}
				</span>
				<span aria-hidden="true" className="hidden text-border sm:inline">
					•
				</span>
				<span className="hidden tabular-nums sm:inline">
					{pagesLeft === 0
						? "Last page"
						: `${pagesLeft} page${pagesLeft > 1 ? "s" : ""} left`}
				</span>
			</p>

			{/* Controls */}
			<div className="flex items-center gap-4">
				{/* Limit Presets */}
				<div
					role="group"
					aria-label="Items per page"
					className="flex items-center gap-1.5 rounded-xl border border-border/50 bg-muted/40 p-1">
					<span className="px-2 text-xs font-medium text-muted-foreground select-none">
						Show
					</span>
					{limitPresets.map((preset) =>
						preset === limit ? (
							<span key={preset} aria-current="true" className={PRESET_ACTIVE}>
								{preset}
							</span>
						) : (
							<Link
								key={preset}
								href={buildSearchHref(
									basePath,
									currentFilters,
									{ limit: preset, page: 1 },
									defaults,
								)}
								prefetch={false}
								scroll={false}
								className={PRESET_INACTIVE}>
								{preset}
							</Link>
						),
					)}
				</div>

				{/* Page Window: [Prev] [N-1] [Active N] [N+1] [Next] */}
				<div className="flex items-center gap-1.5 select-none">
					{prevHref ? (
						<Link
							href={prevHref}
							rel="prev"
							prefetch={false}
							scroll={false}
							aria-label="Previous page"
							className={`${ARROW_BASE} hover:bg-muted/60`}>
							<ChevronIcon direction="left" />
						</Link>
					) : (
						<span
							aria-disabled="true"
							aria-label="Previous page"
							className={`${ARROW_BASE} pointer-events-none opacity-30`}>
							<ChevronIcon direction="left" />
						</span>
					)}

					<div className="flex items-center gap-1 px-0.5">
						{prevHref && (
							<Link
								href={prevHref}
								prefetch={false}
								scroll={false}
								aria-label={`Page ${page - 1}`}
								className="flex size-8 items-center justify-center rounded-lg text-xs font-medium text-muted-foreground tabular-nums transition-colors hover:bg-muted/40 hover:text-foreground">
								{page - 1}
							</Link>
						)}

						<span
							aria-current="page"
							className="flex size-8 scale-115 transform-gpu items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground tabular-nums shadow-sm">
							{page}
						</span>

						{nextHref && (
							<Link
								href={nextHref}
								prefetch={false}
								scroll={false}
								aria-label={`Page ${page + 1}`}
								className="flex size-8 items-center justify-center rounded-lg text-xs font-medium text-muted-foreground tabular-nums transition-colors hover:bg-muted/40 hover:text-foreground">
								{page + 1}
							</Link>
						)}
					</div>

					{nextHref ? (
						<Link
							href={nextHref}
							rel="next"
							prefetch={false}
							scroll={false}
							aria-label="Next page"
							className={`${ARROW_BASE} hover:bg-muted/60`}>
							<ChevronIcon direction="right" />
						</Link>
					) : (
						<span
							aria-disabled="true"
							aria-label="Next page"
							className={`${ARROW_BASE} pointer-events-none opacity-30`}>
							<ChevronIcon direction="right" />
						</span>
					)}
				</div>
			</div>
		</nav>
	);
}
