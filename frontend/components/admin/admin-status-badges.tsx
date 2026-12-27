import { cn } from "@/lib/utils";

const ISSUE_STATUS_STYLES: Record<IssueStatus, { label: string; className: string }> = {
	pending: {
		label: "Pending",
		className: "bg-status-pending text-status-pending-foreground",
	},
	in_progress: {
		label: "In Progress",
		className: "bg-status-progress text-status-progress-foreground",
	},
	resolved: {
		label: "Resolved",
		className: "bg-status-resolved text-status-resolved-foreground",
	},
};

const REVIEW_STATUS_STYLES: Record<ReviewStatus, { label: string; className: string }> = {
	pending: {
		label: "Pending Review",
		className: "bg-status-pending text-status-pending-foreground",
	},
	approved: {
		label: "Approved",
		className: "bg-status-resolved text-status-resolved-foreground",
	},
	rejected: {
		label: "Rejected",
		className: "bg-destructive/15 text-destructive",
	},
};

export function IssueStatusBadge({
	status,
	className,
}: {
	status: IssueStatus;
	className?: string;
}) {
	const style = ISSUE_STATUS_STYLES[status] ?? ISSUE_STATUS_STYLES.pending;

	return (
		<span
			className={cn(
				"inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
				style.className,
				className,
			)}>
			{style.label}
		</span>
	);
}

export function ReviewStatusBadge({
	status,
	className,
}: {
	status: ReviewStatus;
	className?: string;
}) {
	const style = REVIEW_STATUS_STYLES[status] ?? REVIEW_STATUS_STYLES.pending;

	return (
		<span
			className={cn(
				"inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
				style.className,
				className,
			)}>
			{style.label}
		</span>
	);
}
