import { useId } from "react";

import { IssueCard } from "@/components/issues/issue-card";
import ResponsiveGrid from "@/components/responsive-grid";

interface CategoryEntry {
	id: string;
	name: string;
	token: string;
	count: number;
}

interface IssueCategoryTabsProps {
	issues: readonly Issue[];
}

export function IssueResultTab({ issues }: IssueCategoryTabsProps) {
	const rawId = useId();
	const scopeId = `cat-tabs-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

	// Extract unique categories in order of appearance with item counts
	const categoryMap = new Map<string, CategoryEntry>();
	for (const issue of issues) {
		const existing = categoryMap.get(issue.category.id);
		if (existing) {
			existing.count += 1;
		} else {
			categoryMap.set(issue.category.id, {
				id: issue.category.id,
				name: issue.category.name,
				token: `c${categoryMap.size}`,
				count: 1,
			});
		}
	}

	const categories = Array.from(categoryMap.values());

	// Skip the tab bar if there's only 0 or 1 category in the current result set
	if (categories.length <= 1) {
		return (
			<ResponsiveGrid minItemWidth="19rem">
				{issues.map((issue) => (
					<IssueCard key={issue.id} issue={issue} />
				))}
			</ResponsiveGrid>
		);
	}

	// Build minimal, injection-proof CSS rules using only generated tokens (c0, c1, ...)
	const filterRules = categories
		.map(
			({ token }) =>
				`#${scopeId}:has(#${scopeId}-${token}:checked) [data-cat-item]:not([data-cat="${token}"]){display:none}`,
		)
		.join("\n");

	const categoryTabs = (
		<fieldset className="min-w-0 border-0 p-0">
			<legend className="sr-only">Filter issues by category</legend>

			<div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
				{/* "All" Tab */}
				<label
					htmlFor={`${scopeId}-all`}
					className="group inline-flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 hover:text-foreground has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background">
					<input
						id={`${scopeId}-all`}
						type="radio"
						name={scopeId}
						value="all"
						defaultChecked
						className="sr-only"
					/>
					<span>All</span>
					<span className="rounded-full bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-secondary-foreground group-has-checked:bg-primary-foreground/20 group-has-checked:text-primary-foreground">
						{issues.length}
					</span>
				</label>

				{/* Dynamic Category Tabs */}
				{categories.map((cat) => (
					<label
						key={cat.id}
						htmlFor={`${scopeId}-${cat.token}`}
						className="group inline-flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 hover:text-foreground has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background">
						<input
							id={`${scopeId}-${cat.token}`}
							type="radio"
							name={scopeId}
							value={cat.token}
							className="sr-only"
						/>
						<span>{cat.name}</span>
						<span className="rounded-full bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-secondary-foreground group-has-checked:bg-primary-foreground/20 group-has-checked:text-primary-foreground">
							{cat.count}
						</span>
					</label>
				))}
			</div>
		</fieldset>
	);

	return (
		<div id={scopeId} className="w-full">
			<style>{filterRules}</style>

			<ResponsiveGrid minItemWidth="19rem" toolbar={categoryTabs}>
				{issues.map((issue) => {
					const token = categoryMap.get(issue.category.id)?.token;
					return (
						<div
							key={issue.id}
							data-cat-item=""
							data-cat={token}
							className="h-full min-w-0">
							<IssueCard issue={issue} />
						</div>
					);
				})}
			</ResponsiveGrid>
		</div>
	);
}
