import { AlertCircle, Calendar, Eye, Trash2 } from "lucide-react";
import Link from "next/link";

import UserAvatar from "@/components/image/avatar";
import { DeleteIssueDialogButton } from "@/components/issues/delete-issue-dialog-button";

import { AdminIssueStatusDialogButton } from "./admin-issue-status-dialog-button";
import type { AdminIssuesView } from "./admin-issues-url";
import { IssueStatusBadge } from "./admin-status-badges";

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

const STATUS_LABELS: Record<IssueStatus, string> = {
	pending: "pending",
	in_progress: "in progress",
	resolved: "resolved",
};

export interface AdminIssuesListProps {
	items: Issue[];
	view: AdminIssuesView;
	activeStatus?: IssueStatus;
	user: AppUser;
}

export function AdminIssuesList({ items, view, activeStatus, user }: AdminIssuesListProps) {
	if (items.length === 0) {
		const isDeleted = view === "deleted";
		const emptyTitle = isDeleted
			? "No deleted issues"
			: activeStatus
				? `No ${STATUS_LABELS[activeStatus]} issues`
				: "No active issues";
		const emptyDescription = isDeleted
			? "There are currently no soft-deleted civic issues."
			: activeStatus
				? `There are currently no active issues with ${STATUS_LABELS[activeStatus]} status.`
				: "There are currently no active civic issues reported.";

		return (
			<div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card px-6 py-12 text-center shadow-(--shadow-card)">
				<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
					{isDeleted ? (
						<Trash2 className="size-6" aria-hidden="true" />
					) : (
						<AlertCircle className="size-6" aria-hidden="true" />
					)}
				</div>
				<div className="flex flex-col gap-1">
					<h2 className="text-base font-semibold text-foreground">{emptyTitle}</h2>
					<p className="max-w-md text-sm text-muted-foreground">{emptyDescription}</p>
				</div>
			</div>
		);
	}

	const isDeletedView = view === "deleted";

	return (
		<div className="overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
			<div
				className={
					isDeletedView
						? "hidden border-b border-border bg-muted/40 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground lg:grid lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1.6fr)_minmax(0,1.1fr)_auto] lg:items-center lg:gap-4"
						: "hidden border-b border-border bg-muted/40 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,1.1fr)_auto] lg:items-center lg:gap-4"
				}>
				<span>Issue</span>
				<span>{isDeletedView ? "Deletion Details" : "Status"}</span>
				<span>Reported By</span>
				<span className="text-right">Actions</span>
			</div>

			<ul className="divide-y divide-border">
				{items.map((issue) => {
					const createdDate = new Date(issue.createdAt);
					const deletedDate = issue.deletedAt ? new Date(issue.deletedAt) : null;
					const canDelete = user.isAdmin() || user.id === issue.reporterId;

					return (
						<li
							key={issue.id}
							className={
								isDeletedView
									? "flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-muted/30 sm:px-5 lg:grid lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1.6fr)_minmax(0,1.1fr)_auto] lg:items-center lg:gap-4"
									: "flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-muted/30 sm:px-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,1.1fr)_auto] lg:items-center lg:gap-4"
							}>
							{/* Issue Title & Category */}
							<div className="flex min-w-0 flex-col gap-1">
								<Link
									href={`/issues/${issue.id}`}
									className="truncate text-sm font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:underline">
									{issue.name}
								</Link>
								<div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
									<span className="inline-flex shrink-0 items-center rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
										{issue.category.name}
									</span>
									{isDeletedView && <IssueStatusBadge status={issue.status} />}
								</div>
							</div>

							{/* Status or Deletion Details */}
							{isDeletedView ? (
								<div className="flex min-w-0 flex-col gap-1">
									<div className="flex flex-wrap items-center gap-2">
										<span className="inline-flex items-center rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-destructive">
											Deleted
										</span>
										{deletedDate && (
											<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
												<Calendar className="size-3" aria-hidden="true" />
												<time dateTime={deletedDate.toISOString()}>
													{DATE_FMT.format(deletedDate)}
												</time>
											</span>
										)}
									</div>
									{issue.deleteReason && (
										<p className="line-clamp-2 text-xs text-muted-foreground">
											{issue.deleteReason}
										</p>
									)}
								</div>
							) : (
								<div className="flex items-center">
									<IssueStatusBadge status={issue.status} />
								</div>
							)}

							{/* Reporter & Created Date */}
							<div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start lg:gap-1">
								<div className="flex min-w-0 items-center gap-2">
									<UserAvatar user={issue.reporter} width={26} height={26} />
									<span className="truncate text-xs font-medium text-foreground">
										{issue.reporter.name}
									</span>
								</div>
								<span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
									<Calendar className="size-3" aria-hidden="true" />
									<time dateTime={createdDate.toISOString()}>
										{DATE_FMT.format(createdDate)}
									</time>
								</span>
							</div>

							{/* Actions */}
							<div className="flex flex-wrap items-center justify-end gap-2">
								{!isDeletedView && (
									<>
										<AdminIssueStatusDialogButton
											issueId={issue.id}
											currentStatus={issue.status}
											issueTitle={issue.name}
										/>
										{canDelete && (
											<DeleteIssueDialogButton
												issueId={issue.id}
												issueTitle={issue.name}
												size="sm"
											/>
										)}
									</>
								)}
								<Link
									href={`/issues/${issue.id}`}
									aria-label={`View issue ${issue.name}`}
									className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-primary/50 hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
									<Eye className="size-4" aria-hidden="true" />
								</Link>
							</div>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
