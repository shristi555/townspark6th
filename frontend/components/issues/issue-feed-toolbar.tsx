import { ClearFiltersButton } from "@/components/filters/clear-filters-button";
import { UrlDateRangePicker } from "@/components/filters/url-date-range-picker";
import { UrlSearchInput } from "@/components/filters/url-search-input";
import { type SortOption, UrlSortControls } from "@/components/filters/url-sort-controls";
import { issueOrderByOptions } from "@/lib/services/issue-service";

const SORT_LABELS: Record<(typeof issueOrderByOptions)[number], string> = {
	name: "Title",
	category: "Category",
	creation_time: "Date Created",
};

const ISSUE_SORT_OPTIONS: readonly SortOption[] = issueOrderByOptions.map((value) => ({
	value,
	label: SORT_LABELS[value] ?? value,
}));

const ISSUE_FILTER_KEYS = [
	"searchQuery",
	"category",
	"SortField",
	"orderByDirection",
	"from",
	"to",
] as const;

export function IssueFeedToolbar() {
	return (
		<section
			aria-label="Search and filter issues"
			className="flex flex-col gap-3 rounded-xl border border-light-outline bg-light-surface-container p-3.5 shadow-(--shadow-card) dark:border-dark-outline dark:bg-dark-surface-container sm:flex-row sm:flex-wrap sm:items-center">
			<div className="min-w-0 flex-1 sm:min-w-[240px]">
				<UrlSearchInput placeholder="Search issues by title..." />
			</div>

			<div className="flex flex-wrap items-center gap-2">
				<UrlSortControls options={ISSUE_SORT_OPTIONS} />
				<UrlDateRangePicker />
				<ClearFiltersButton filterKeys={ISSUE_FILTER_KEYS} />
			</div>
		</section>
	);
}
