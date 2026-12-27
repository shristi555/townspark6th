import { ArrowUpRight, Calendar } from "lucide-react";
import Link from "next/link";

import { AppImage } from "@/components/image/app-image";
import UserAvatar from "@/components/image/avatar";

import { IssueStatusBadge } from "./admin-status-badges";

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "short",
	day: "numeric",
});

export interface UpdateApprovalParentIssueCardProps {
	issue: Issue;
}

export function UpdateApprovalParentIssueCard({ issue }: UpdateApprovalParentIssueCardProps) {
	const leadImage = issue.images.map((img) => img.trim()).find(Boolean);
	const reportedDate = new Date(issue.createdAt);

	return (
		<section
			aria-labelledby="parent-issue-heading"
			className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
			<div className="flex items-center justify-between gap-2">
				<h2
					id="parent-issue-heading"
					className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
					Parent Issue
				</h2>
				<IssueStatusBadge status={issue.status} />
			</div>

			<div className="flex items-start gap-3.5">
				{leadImage && (
					<div className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
						<AppImage
							src={leadImage}
							alt={issue.name}
							width={80}
							height={80}
							sizePreset="thumbnail"
							className="size-full object-cover"
						/>
					</div>
				)}

				<div className="flex min-w-0 flex-1 flex-col gap-1.5">
					<span className="inline-flex w-fit items-center rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">
						{issue.category.name}
					</span>
					<h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
						{issue.name}
					</h3>
				</div>
			</div>

			<p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
				{issue.description}
			</p>

			<div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3">
				<div className="flex min-w-0 items-center gap-2">
					<UserAvatar user={issue.reporter} width={28} height={28} />
					<div className="flex min-w-0 flex-col">
						<span className="truncate text-xs font-semibold text-foreground">
							{issue.reporter.name}
						</span>
						<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
							<Calendar className="size-3" aria-hidden="true" />
							<time dateTime={reportedDate.toISOString()}>
								{DATE_FMT.format(reportedDate)}
							</time>
						</span>
					</div>
				</div>
			</div>

			<Link
				href={`/issues/${issue.id}`}
				className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
				<span>View Full Issue</span>
				<ArrowUpRight className="size-3.5" aria-hidden="true" />
			</Link>
		</section>
	);
}
