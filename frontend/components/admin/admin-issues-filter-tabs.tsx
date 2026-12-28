import Link from "next/link";

import { cn } from "@/lib/utils";

import {
	ADMIN_ISSUE_STATUS_OPTIONS,
	type AdminIssuesQuery,
	type AdminIssuesView,
	buildAdminIssuesHref,
} from "./admin-issues-url";

const VIEW_TABS: readonly { value: AdminIssuesView; label: string }[] = [
	{ value: "active", label: "Active Issues" },
	{ value: "deleted", label: "Deleted Issues" },
] as const;

const STATUS_LABELS: Record<IssueStatus, string> = {
	pending: "Pending",
	in_progress: "In Progress",
	resolved: "Resolved",
};

export interface AdminIssuesFilterTabsProps {
	currentQuery: AdminIssuesQuery;
}

export function AdminIssuesFilterTabs({ currentQuery }: AdminIssuesFilterTabsProps) {
	return (
		<div className="flex flex-col gap-3">
			{/* Primary View Tabs */}
			<nav
				aria-label="Switch between active and deleted issues"
				className="flex flex-wrap items-center gap-2">
				{VIEW_TABS.map((tab) => {
					const isActive = currentQuery.view === tab.value;
					const href = buildAdminIssuesHref(currentQuery, {
						view: tab.value,
						status: tab.value === "deleted" ? undefined : currentQuery.status,
						page: 1,
					});

					return (
						<Link
							key={tab.value}
							href={href}
							aria-current={isActive ? "page" : undefined}
							className={cn(
								"inline-flex h-9 items-center rounded-lg border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								isActive
									? "border-primary bg-primary text-primary-foreground shadow-xs"
									: "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
							)}>
							{tab.label}
						</Link>
					);
				})}
			</nav>

			{/* Optional Status Filter Pills (Active View Only) */}
			{currentQuery.view === "active" && (
				<nav
					aria-label="Filter active issues by status"
					className="flex flex-wrap items-center gap-1.5">
					<Link
						href={buildAdminIssuesHref(currentQuery, {
							status: undefined,
							page: 1,
						})}
						aria-current={!currentQuery.status ? "page" : undefined}
						className={cn(
							"inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
							!currentQuery.status
								? "border-foreground/20 bg-secondary text-secondary-foreground font-semibold"
								: "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
						)}>
						All
					</Link>

					{ADMIN_ISSUE_STATUS_OPTIONS.map((status) => {
						const isActive = currentQuery.status === status;
						const href = buildAdminIssuesHref(currentQuery, {
							status,
							page: 1,
						});

						return (
							<Link
								key={status}
								href={href}
								aria-current={isActive ? "page" : undefined}
								className={cn(
									"inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
									isActive
										? "border-foreground/20 bg-secondary text-secondary-foreground font-semibold"
										: "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
								)}>
								{STATUS_LABELS[status]}
							</Link>
						);
					})}
				</nav>
			)}
		</div>
	);
}
