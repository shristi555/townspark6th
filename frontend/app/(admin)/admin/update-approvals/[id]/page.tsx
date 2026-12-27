import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ReviewStatusBadge } from "@/components/admin/admin-status-badges";
import { UpdateApprovalDecisionPanel } from "@/components/admin/update-approval-decision-panel";
import { UpdateApprovalParentIssueCard } from "@/components/admin/update-approval-parent-issue-card";
import { UpdateApprovalProofGallery } from "@/components/admin/update-approval-proof-gallery";
import { UpdateApprovalSummaryCard } from "@/components/admin/update-approval-summary-card";
import { fetchAdminUpdateApprovalById } from "@/lib/services/admin-service";

interface UpdateApprovalDetailsPageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({
	params,
}: UpdateApprovalDetailsPageProps): Promise<Metadata> {
	const { id } = await params;
	const approval = await fetchAdminUpdateApprovalById(id);

	return {
		title: `${approval.title} — Update Approval — Townspark Admin`,
		description: approval.description.slice(0, 160),
	};
}

export default async function UpdateApprovalDetailsPage({
	params,
}: UpdateApprovalDetailsPageProps) {
	const { id } = await params;
	const approval = await fetchAdminUpdateApprovalById(id);

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				backHref="/admin/update-approvals"
				backLabel="Back to Update Approvals"
				title="Update Approval Details"
				description={`Reviewing progress update request for "${approval.issue.name}".`}
				actions={<ReviewStatusBadge status={approval.review} />}
			/>

			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
				{/* Main Column */}
				<div className="flex min-w-0 flex-col gap-6">
					<UpdateApprovalSummaryCard approval={approval} />
					<UpdateApprovalProofGallery proofImages={approval.proofImages} />
				</div>

				{/* Sidebar Column */}
				<aside className="flex flex-col gap-5 lg:sticky lg:top-6">
					<UpdateApprovalDecisionPanel approval={approval} />
					<UpdateApprovalParentIssueCard issue={approval.issue} />
				</aside>
			</div>
		</div>
	);
}
