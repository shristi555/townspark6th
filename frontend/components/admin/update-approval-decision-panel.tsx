import { CheckCircle2, ShieldAlert } from "lucide-react";

import { ReviewStatusBadge } from "./admin-status-badges";
import { ApproveUpdateButton, RejectUpdateButton } from "./approval-decision-dialog-button";

export interface UpdateApprovalDecisionPanelProps {
	approval: AdminUpdateApproval;
}

export function UpdateApprovalDecisionPanel({ approval }: UpdateApprovalDecisionPanelProps) {
	if (approval.review === "pending") {
		return (
			<section
				aria-labelledby="decision-panel-heading"
				className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
				<div className="flex flex-col gap-1">
					<div className="flex items-center gap-2">
						<ShieldAlert className="size-4 text-primary" aria-hidden="true" />
						<h2
							id="decision-panel-heading"
							className="text-sm font-semibold text-foreground">
							Moderation Decision
						</h2>
					</div>
					<p className="text-xs leading-relaxed text-muted-foreground">
						Review the submitted details and proof photos, then approve or reject with a
						written reason.
					</p>
				</div>

				<div className="flex flex-col gap-2.5">
					<ApproveUpdateButton progressId={approval.id} />
					<RejectUpdateButton progressId={approval.id} />
				</div>
			</section>
		);
	}

	return (
		<section
			aria-labelledby="decision-panel-heading"
			className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
			<div className="flex items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<CheckCircle2 className="size-4 text-muted-foreground" aria-hidden="true" />
					<h2
						id="decision-panel-heading"
						className="text-sm font-semibold text-foreground">
						Recorded Decision
					</h2>
				</div>
				<ReviewStatusBadge status={approval.review} />
			</div>

			{approval.reviewReason ? (
				<div className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
					{approval.reviewReason}
				</div>
			) : (
				<p className="text-xs text-muted-foreground">
					This update request has already been reviewed.
				</p>
			)}
		</section>
	);
}
