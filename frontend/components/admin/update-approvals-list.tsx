import { ArrowRight, Calendar, ClipboardList, Eye } from "lucide-react";
import Link from "next/link";

import UserAvatar from "@/components/image/avatar";

import { IssueStatusBadge, ReviewStatusBadge } from "./admin-status-badges";

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

export interface UpdateApprovalsListProps {
	items: AdminUpdateApproval[];
	activeReview: ReviewStatus;
}

export function UpdateApprovalsList({ items, activeReview }: UpdateApprovalsListProps) {
	if (items.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card px-6 py-12 text-center shadow-(--shadow-card)">
				<div className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
					<ClipboardList className="size-6" aria-hidden="true" />
				</div>
				<div className="flex flex-col gap-1">
					<h2 className="text-base font-semibold text-foreground">
						No {activeReview} update approvals
					</h2>
					<p className="max-w-md text-sm text-muted-foreground">
						There are currently no progress update requests with {activeReview} status.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="overflow-hidden rounded-xl border border-border bg-card shadow-(--shadow-card)">
			<div className="hidden border-b border-border bg-muted/40 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-4">
				<span>Update &amp; Issue</span>
				<span>Status Transition</span>
				<span>Review</span>
				<span>Submitted By</span>
				<span className="text-right">View</span>
			</div>

			<ul className="divide-y divide-border">
				{items.map((item) => {
					const createdDate = new Date(item.createdAt);

					return (
						<li
							key={item.id}
							className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-muted/30 sm:px-5 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-4">
							{/* Update Title & Parent Issue */}
							<div className="flex min-w-0 flex-col gap-1">
								<Link
									href={`/admin/update-approvals/${item.id}`}
									className="truncate text-sm font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:underline">
									{item.title}
								</Link>
								<div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
									<span className="truncate font-medium text-foreground/80">
										{item.issue.name}
									</span>
									<span className="inline-flex shrink-0 items-center rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
										{item.issue.category.name}
									</span>
								</div>
							</div>

							{/* Requested Status Transition */}
							<div className="flex flex-wrap items-center gap-1.5">
								<IssueStatusBadge status={item.issue.status} />
								<ArrowRight
									className="size-3.5 shrink-0 text-muted-foreground"
									aria-hidden="true"
								/>
								<IssueStatusBadge status={item.newStatus} />
							</div>

							{/* Review Badge */}
							<div className="flex items-center">
								<ReviewStatusBadge status={item.review} />
							</div>

							{/* Author & Date */}
							<div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start lg:gap-1">
								<div className="flex min-w-0 items-center gap-2">
									<UserAvatar user={item.author} width={26} height={26} />
									<span className="truncate text-xs font-medium text-foreground">
										{item.author.name}
									</span>
								</div>
								<span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
									<Calendar className="size-3" aria-hidden="true" />
									<time dateTime={createdDate.toISOString()}>
										{DATE_FMT.format(createdDate)}
									</time>
								</span>
							</div>

							{/* View Details Icon Link */}
							<div className="flex items-center justify-end">
								<Link
									href={`/admin/update-approvals/${item.id}`}
									aria-label={`View details for ${item.title}`}
									className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-primary/50 hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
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
