"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { Loader2, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IssuesService } from "@/lib/services/issue-service";
import { cn } from "@/lib/utils";

const MIN_REASON_LENGTH = 3;
const MAX_REASON_LENGTH = 500;

export interface DeleteIssueDialogButtonProps {
	issueId: string;
	issueTitle?: string;
	size?: "sm" | "default";
	redirectTo?: string;
	className?: string;
}

export function DeleteIssueDialogButton({
	issueId,
	issueTitle,
	size = "default",
	redirectTo,
	className,
}: DeleteIssueDialogButtonProps) {
	const router = useRouter();
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const descriptionId = useId();
	const textareaId = useId();

	const [reason, setReason] = useState("");
	const [validationError, setValidationError] = useState<string | null>(null);
	const [serverError, setServerError] = useState<string | null>(null);
	const [hasSubmittedThisOpen, setHasSubmittedThisOpen] = useState(false);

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
		action: async (trimmedReason: string) => await IssuesService.delete(issueId, trimmedReason),
		onSuccess: () => {
			toast.success("Issue deleted.");
			dialogRef.current?.close();
			resetDialogState();
			if (redirectTo) {
				router.push(redirectTo);
			} else {
				router.refresh();
			}
		},
		onError: (err) => {
			setServerError(err.message);
		},
		label: "Delete Issue",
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
		if (isPending) return;

		const trimmedReason = reason.trim();
		if (trimmedReason.length < MIN_REASON_LENGTH) {
			setValidationError(
				`Please provide a deletion reason of at least ${MIN_REASON_LENGTH} characters.`,
			);
			return;
		}

		if (trimmedReason.length > MAX_REASON_LENGTH) {
			setValidationError(`Deletion reason must be at most ${MAX_REASON_LENGTH} characters.`);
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
				variant="destructive"
				size={size}
				onClick={handleOpen}
				className={cn(className)}>
				<Trash2 className="size-4" aria-hidden="true" />
				<span>{size === "sm" ? "Delete" : "Delete Issue"}</span>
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
								Delete Issue
							</h3>
							<p id={descriptionId} className="text-sm text-muted-foreground">
								{issueTitle
									? `Deleting "${issueTitle}" will remove it from public listings. Please provide a reason below.`
									: "Deleting this issue will remove it from public listings. Please provide a reason below."}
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
						<Label htmlFor={textareaId}>Deletion reason</Label>
						<Textarea
							id={textareaId}
							value={reason}
							onChange={(event) => {
								setReason(event.target.value);
								if (validationError) {
									setValidationError(null);
								}
							}}
							placeholder="Explain why this issue is being deleted (e.g. duplicate report, resolved elsewhere)..."
							rows={4}
							minLength={MIN_REASON_LENGTH}
							maxLength={MAX_REASON_LENGTH}
							required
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
						<Button type="submit" variant="destructive" disabled={isPending}>
							{isPending && (
								<Loader2 className="size-4 animate-spin" aria-hidden="true" />
							)}
							<span>{isPending ? "Deleting..." : "Confirm Delete"}</span>
						</Button>
					</div>
				</form>
			</dialog>
		</>
	);
}
