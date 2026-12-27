import Link from "next/link";

import { reviewStatusOptions } from "@/lib/services/admin-service";
import { cn } from "@/lib/utils";

import { buildAdminApprovalsHref, getEffectiveReview } from "./update-approvals-url";

const REVIEW_TAB_LABELS: Record<ReviewStatus, string> = {
	pending: "Pending",
	approved: "Approved",
	rejected: "Rejected",
};

export interface UpdateApprovalsFilterTabsProps {
	currentQuery: AdminUpdateApprovalQuery;
}

export function UpdateApprovalsFilterTabs({ currentQuery }: UpdateApprovalsFilterTabsProps) {
	const activeReview = getEffectiveReview(currentQuery.review);

	return (
		<nav
			aria-label="Filter update approvals by review status"
			className="flex flex-wrap items-center gap-2">
			{reviewStatusOptions.map((status) => {
				const isActive = status === activeReview;
				const href = buildAdminApprovalsHref(currentQuery, {
					review: status,
					page: 1,
				});

				return (
					<Link
						key={status}
						href={href}
						aria-current={isActive ? "page" : undefined}
						className={cn(
							"inline-flex h-9 items-center rounded-lg border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
							isActive
								? "border-primary bg-primary text-primary-foreground shadow-xs"
								: "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
						)}>
						{REVIEW_TAB_LABELS[status]}
					</Link>
				);
			})}
		</nav>
	);
}
