import { Building2, CheckCircle2, Clock, FileText } from "lucide-react";

import { AdminStatCard } from "./admin-stat-card";

export interface AdminCategoryStatsStripProps {
	category: IssueCategoryDetails;
}

export function AdminCategoryStatsStrip({ category }: AdminCategoryStatsStripProps) {
	return (
		<section
			aria-label="Category statistics"
			className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
			<AdminStatCard
				label="Total Issues"
				value={category.totalIssues}
				description="Active issues in this category"
				icon={<FileText className="size-5" aria-hidden="true" />}
			/>

			<AdminStatCard
				label="Pending Issues"
				value={category.pendingIssues}
				description="Awaiting municipality action"
				iconClassName="bg-status-pending text-status-pending-foreground"
				icon={<Clock className="size-5" aria-hidden="true" />}
			/>

			<AdminStatCard
				label="Solved Issues"
				value={category.solvedIssues}
				description="Marked completed and closed"
				iconClassName="bg-status-resolved text-status-resolved-foreground"
				icon={<CheckCircle2 className="size-5" aria-hidden="true" />}
			/>

			<AdminStatCard
				label="Municipalities"
				value={category.totalMunicipalities}
				description="Distinct areas affected"
				iconClassName="bg-status-progress text-status-progress-foreground"
				icon={<Building2 className="size-5" aria-hidden="true" />}
			/>
		</section>
	);
}
