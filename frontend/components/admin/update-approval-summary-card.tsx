import { ArrowRight, Calendar, Clock, MessageSquareText } from "lucide-react";

import UserAvatar from "@/components/image/avatar";

import { IssueStatusBadge, ReviewStatusBadge } from "./admin-status-badges";

const DATE_TIME_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
	hour: "numeric",
	minute: "2-digit",
});

export interface UpdateApprovalSummaryCardProps {
	approval: AdminUpdateApproval;
}

export function UpdateApprovalSummaryCard({ approval }: UpdateApprovalSummaryCardProps) {
	const createdDate = new Date(approval.createdAt);
	const updatedDate = new Date(approval.updatedAt);

	return (
		<section
			aria-labelledby="update-summary-heading"
			className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="flex min-w-0 flex-col gap-1.5">
					<span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
						Progress Update Request
					</span>
					<h2
						id="update-summary-heading"
						className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
						{approval.title}
					</h2>
				</div>

				<ReviewStatusBadge status={approval.review} />
			</div>

			{/* Status Transition & Metadata */}
			<div className="grid grid-cols-1 gap-4 rounded-lg border border-border/80 bg-background/60 p-4 sm:grid-cols-2">
				<div className="flex flex-col gap-1.5">
					<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
						Requested Status Transition
					</span>
					<div className="flex flex-wrap items-center gap-2">
						<IssueStatusBadge status={approval.issue.status} />
						<ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
						<IssueStatusBadge status={approval.newStatus} />
					</div>
				</div>

				<div className="flex flex-col gap-1.5">
					<span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
						Submitted By
					</span>
					<div className="flex items-center gap-2.5">
						<UserAvatar user={approval.author} width={30} height={30} />
						<span className="truncate text-sm font-semibold text-foreground">
							{approval.author.name}
						</span>
					</div>
				</div>

				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					<Calendar className="size-3.5 shrink-0" aria-hidden="true" />
					<span>Submitted:</span>
					<time
						dateTime={createdDate.toISOString()}
						className="font-medium text-foreground">
						{DATE_TIME_FMT.format(createdDate)}
					</time>
				</div>

				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					<Clock className="size-3.5 shrink-0" aria-hidden="true" />
					<span>Last updated:</span>
					<time
						dateTime={updatedDate.toISOString()}
						className="font-medium text-foreground">
						{DATE_TIME_FMT.format(updatedDate)}
					</time>
				</div>
			</div>

			{/* Update Description */}
			<div className="flex flex-col gap-2">
				<h3 className="text-sm font-semibold text-foreground">Update Details</h3>
				<p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground/90">
					{approval.description}
				</p>
			</div>

			{/* Recorded Review Reason (when reviewed) */}
			{approval.reviewReason && (
				<div className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/40 p-4">
					<div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
						<MessageSquareText className="size-3.5" aria-hidden="true" />
						<span>Admin Review Reason</span>
					</div>
					<p className="whitespace-pre-wrap break-words text-sm text-foreground">
						{approval.reviewReason}
					</p>
				</div>
			)}
		</section>
	);
}
