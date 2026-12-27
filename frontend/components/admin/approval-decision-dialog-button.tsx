"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Check, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AdminService } from "@/lib/services/admin-service";

type DecisionMode = "approve" | "reject";

interface ApprovalDecisionDialogButtonProps {
	progressId: string;
	mode: DecisionMode;
}

const MODE_COPY: Record<
	DecisionMode,
	{
		triggerLabel: string;
		dialogTitle: string;
		dialogDescription: string;
		reasonLabel: string;
		reasonPlaceholder: string;
		confirmLabel: string;
		pendingLabel: string;
		successToast: string;
	}
> = {
	approve: {
		triggerLabel: "Approve Update",
		dialogTitle: "Approve Progress Update",
		dialogDescription:
			"Approving this request will record your decision and update the parent issue status.",
		reasonLabel: "Approval reason",
		reasonPlaceholder: "Describe why this progress update is verified and approved...",
		confirmLabel: "Confirm Approval",
		pendingLabel: "Approving...",
		successToast: "Progress update approved.",
	},
	reject: {
		triggerLabel: "Reject Update",
		dialogTitle: "Reject Progress Update",
		dialogDescription:
			"Rejecting this request will leave the parent issue status unchanged and record your explanation.",
		reasonLabel: "Rejection reason",
		reasonPlaceholder: "Explain why this progress update cannot be approved...",
		confirmLabel: "Confirm Rejection",
		pendingLabel: "Rejecting...",
		successToast: "Progress update rejected.",
	},
};

function ApprovalDecisionDialogButton({ progressId, mode }: ApprovalDecisionDialogButtonProps) {
	const router = useRouter();
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const descriptionId = useId();
	const textareaId = useId();

	const [reason, setReason] = useState("");
	const [validationError, setValidationError] = useState<string | null>(null);
	const [serverError, setServerError] = useState<string | null>(null);
	const [hasSubmittedThisOpen, setHasSubmittedThisOpen] = useState(false);

	const copy = MODE_COPY[mode];
	const isApprove = mode === "approve";

	const resetDialogState = () => {
		setReason("");
		setValidationError(null);
		setServerError(null);
		setHasSubmittedThisOpen(false);
	};

	const {
		isPending,
		execute,
		error: actionError,
	} = useEdenAction({
		action: async (trimmedReason: string) =>
			isApprove
				? await AdminService.approveUpdate(progressId, trimmedReason)
				: await AdminService.rejectUpdate(progressId, trimmedReason),
		onSuccess: () => {
			toast.success(copy.successToast);
			dialogRef.current?.close();
			resetDialogState();
			router.refresh();
		},
		onError: (err) => {
			setServerError(err.message);
		},
		label: isApprove ? "Approve Progress Update" : "Reject Progress Update",
	});

	const handleOpen = () => {
		if (!dialogRef.current?.open) {
			resetDialogState();
			dialogRef.current?.showModal();
		}
	};

	const handleCloseButton = () => {
		if (isPending) return;
		dialogRef.current?.close();
	};

	const handleDialogClose = () => {
		resetDialogState();
	};

	const handleDialogCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
		if (isPending) {
			event.preventDefault();
		}
	};

	const handleConfirm = () => {
		const trimmedReason = reason.trim();
		if (!trimmedReason) {
			setValidationError("Please provide a review reason before submitting.");
			return;
		}

		setValidationError(null);
		setServerError(null);
		setHasSubmittedThisOpen(true);
		execute(trimmedReason);
	};

	const activeError =
		validationError ?? serverError ?? (hasSubmittedThisOpen ? actionError : null);

	return (
		<>
			<Button
				type="button"
				variant={isApprove ? "default" : "destructive"}
				size="lg"
				onClick={handleOpen}
				className="w-full justify-center">
				{isApprove ? (
					<Check className="size-4" aria-hidden="true" />
				) : (
					<X className="size-4" aria-hidden="true" />
				)}
				<span>{copy.triggerLabel}</span>
			</Button>

			<dialog
				ref={dialogRef}
				aria-labelledby={titleId}
				aria-describedby={descriptionId}
				onCancel={handleDialogCancel}
				onClose={handleDialogClose}
				className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-black/50 backdrop:backdrop-blur-xs">
				<div className="flex flex-col gap-4 p-5 sm:p-6">
					<div className="flex items-start justify-between gap-3">
						<div className="flex flex-col gap-1">
							<h3
								id={titleId}
								className="text-lg font-bold tracking-tight text-foreground">
								{copy.dialogTitle}
							</h3>
							<p id={descriptionId} className="text-sm text-muted-foreground">
								{copy.dialogDescription}
							</p>
						</div>

						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							onClick={handleCloseButton}
							disabled={isPending}
							aria-label="Close dialog">
							<X className="size-4" aria-hidden="true" />
						</Button>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor={textareaId}>{copy.reasonLabel}</Label>
						<Textarea
							id={textareaId}
							value={reason}
							onChange={(event) => {
								setReason(event.target.value);
								if (validationError) {
									setValidationError(null);
								}
							}}
							placeholder={copy.reasonPlaceholder}
							rows={4}
							disabled={isPending}
							aria-invalid={Boolean(activeError)}
						/>
					</div>

					{activeError && (
						<div
							role="alert"
							className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
							{activeError}
						</div>
					)}

					<div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
						<Button
							type="button"
							variant="outline"
							onClick={handleCloseButton}
							disabled={isPending}>
							Cancel
						</Button>
						<Button
							type="button"
							variant={isApprove ? "default" : "destructive"}
							onClick={handleConfirm}
							disabled={isPending}>
							{isPending && (
								<Loader2 className="size-4 animate-spin" aria-hidden="true" />
							)}
							<span>{isPending ? copy.pendingLabel : copy.confirmLabel}</span>
						</Button>
					</div>
				</div>
			</dialog>
		</>
	);
}

export function ApproveUpdateButton({ progressId }: { progressId: string }) {
	return <ApprovalDecisionDialogButton progressId={progressId} mode="approve" />;
}

export function RejectUpdateButton({ progressId }: { progressId: string }) {
	return <ApprovalDecisionDialogButton progressId={progressId} mode="reject" />;
}
