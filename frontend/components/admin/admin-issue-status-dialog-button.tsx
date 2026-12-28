"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Loader2, SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AdminService } from "@/lib/services/admin-service";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: readonly {
	value: IssueStatus;
	label: string;
	description: string;
}[] = [
	{
		value: "pending",
		label: "Pending",
		description: "Awaiting triage or municipality assignment.",
	},
	{
		value: "in_progress",
		label: "In Progress",
		description: "Actively being investigated or repaired.",
	},
	{
		value: "resolved",
		label: "Resolved",
		description: "Completed and verified as fixed.",
	},
] as const;

export interface AdminIssueStatusDialogButtonProps {
	issueId: string;
	currentStatus: IssueStatus;
	issueTitle?: string;
}

export function AdminIssueStatusDialogButton({
	issueId,
	currentStatus,
	issueTitle,
}: AdminIssueStatusDialogButtonProps) {
	const router = useRouter();
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const descriptionId = useId();
	const radioGroupName = useId();

	const [selectedStatus, setSelectedStatus] = useState<IssueStatus>(currentStatus);
	const [serverError, setServerError] = useState<string | null>(null);
	const [hasSubmittedThisOpen, setHasSubmittedThisOpen] = useState(false);

	const resetDialogState = () => {
		setSelectedStatus(currentStatus);
		setServerError(null);
		setHasSubmittedThisOpen(false);
	};

	const {
		isPending,
		execute,
		error: actionError,
	} = useEdenAction({
		action: async (nextStatus: IssueStatus) =>
			await AdminService.updateIssueStatus(issueId, nextStatus),
		onSuccess: () => {
			toast.success("Issue status updated.");
			dialogRef.current?.close();
			resetDialogState();
			router.refresh();
		},
		onError: (err) => {
			setServerError(err.message);
		},
		label: "Update Issue Status",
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

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (isPending || selectedStatus === currentStatus) return;

		setServerError(null);
		setHasSubmittedThisOpen(true);
		execute(selectedStatus);
	};

	const activeError = serverError ?? (hasSubmittedThisOpen ? actionError : null);

	return (
		<>
			<Button type="button" variant="outline" size="sm" onClick={handleOpen}>
				<SlidersHorizontal className="size-3.5" aria-hidden="true" />
				<span>Status</span>
			</Button>

			<dialog
				ref={dialogRef}
				aria-labelledby={titleId}
				aria-describedby={descriptionId}
				onCancel={handleDialogCancel}
				onClose={handleDialogClose}
				className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-black/50 backdrop:backdrop-blur-xs">
				<form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5 sm:p-6">
					<div className="flex items-start justify-between gap-3">
						<div className="flex flex-col gap-1">
							<h3
								id={titleId}
								className="text-lg font-bold tracking-tight text-foreground">
								Update Issue Status
							</h3>
							<p id={descriptionId} className="text-sm text-muted-foreground">
								{issueTitle
									? `Select the new status for "${issueTitle}".`
									: "Select the new status for this civic issue."}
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

					<fieldset className="flex flex-col gap-2" disabled={isPending}>
						<legend className="sr-only">Issue status</legend>
						{STATUS_OPTIONS.map((option) => {
							const isSelected = selectedStatus === option.value;
							return (
								<label
									key={option.value}
									className={cn(
										"flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
										isSelected
											? "border-primary bg-primary/5"
											: "border-border bg-background hover:bg-muted/50",
									)}>
									<input
										type="radio"
										name={radioGroupName}
										value={option.value}
										checked={isSelected}
										onChange={() => {
											setSelectedStatus(option.value);
											if (serverError) {
												setServerError(null);
											}
										}}
										className="mt-0.5 size-4 accent-primary"
									/>
									<span className="flex min-w-0 flex-col gap-0.5">
										<span className="text-sm font-semibold text-foreground">
											{option.label}
										</span>
										<span className="text-xs text-muted-foreground">
											{option.description}
										</span>
									</span>
								</label>
							);
						})}
					</fieldset>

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
							type="submit"
							disabled={isPending || selectedStatus === currentStatus}>
							{isPending && (
								<Loader2 className="size-4 animate-spin" aria-hidden="true" />
							)}
							<span>{isPending ? "Saving..." : "Save Status"}</span>
						</Button>
					</div>
				</form>
			</dialog>
		</>
	);
}
