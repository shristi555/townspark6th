import { CheckCircle2, ClipboardCheck, Clock, FileText, Trash2, Wrench } from "lucide-react";

import { AdminStatCard } from "./admin-stat-card";

export interface AdminStatsGridProps {
	stats: AdminStats;
}

export function AdminStatsGrid({ stats }: AdminStatsGridProps) {
	return (
		<section
			aria-label="Platform statistics"
			className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<AdminStatCard
				label="Total Issues"
				value={stats.totalIssues}
				description="All civic issues reported"
				icon={<FileText className="size-5" aria-hidden="true" />}
			/>

			<AdminStatCard
				label="Pending Issues"
				value={stats.pendingIssues}
				description="Awaiting municipality action"
				iconClassName="bg-status-pending text-status-pending-foreground"
				icon={<Clock className="size-5" aria-hidden="true" />}
			/>

			<AdminStatCard
				label="In Progress Issues"
				value={stats.inProgressIssues}
				description="Actively being worked on"
				iconClassName="bg-status-progress text-status-progress-foreground"
				icon={<Wrench className="size-5" aria-hidden="true" />}
			/>

			<AdminStatCard
				label="Resolved Issues"
				value={stats.resolvedIssues}
				description="Marked completed and closed"
				iconClassName="bg-status-resolved text-status-resolved-foreground"
				icon={<CheckCircle2 className="size-5" aria-hidden="true" />}
			/>

			<AdminStatCard
				label="Pending Update Approvals"
				value={stats.pendingUpdateApprovals}
				description="Progress updates awaiting review"
				href="/admin/update-approvals?review=pending"
				linkLabel="Review queue"
				iconClassName="bg-status-verification text-status-verification-foreground"
				icon={<ClipboardCheck className="size-5" aria-hidden="true" />}
			/>

			<AdminStatCard
				label="Deleted Issues"
				value={stats.deletedIssues}
				description="Soft-deleted civic issue reports"
				href="/admin/issues?view=deleted"
				linkLabel="View deleted"
				iconClassName="bg-destructive/15 text-destructive"
				icon={<Trash2 className="size-5" aria-hidden="true" />}
			/>
		</section>
	);
}
