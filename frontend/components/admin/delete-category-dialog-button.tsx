"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { AlertCircle, Loader2, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CategoriesService } from "@/lib/services/categories-service";
import { cn } from "@/lib/utils";

export interface DeleteCategoryDialogButtonProps {
	categoryId: string;
	categoryName: string;
	size?: "sm" | "default";
	redirectTo?: string;
	className?: string;
}

export function DeleteCategoryDialogButton({
	categoryId,
	categoryName,
	size = "default",
	redirectTo,
	className,
}: DeleteCategoryDialogButtonProps) {
	const router = useRouter();
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const descriptionId = useId();

	const [serverError, setServerError] = useState<string | null>(null);
	const [hasSubmittedThisOpen, setHasSubmittedThisOpen] = useState(false);

	const resetDialogState = () => {
		setServerError(null);
		setHasSubmittedThisOpen(false);
	};

	const {
		isPending,
		execute,
		error: actionError,
	} = useEdenAction({
		action: async () => await CategoriesService.delete(categoryId),
		onSuccess: () => {
			toast.success("Category deleted successfully.");
			dialogRef.current?.close();
			resetDialogState();
			if (redirectTo) {
				router.push(redirectTo);
				router.refresh();
			} else {
				router.refresh();
			}
		},
		onError: (err) => {
			setServerError(err.message);
		},
		label: "Delete Category",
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

	const handleConfirmDelete = () => {
		if (isPending) return;
		setServerError(null);
		setHasSubmittedThisOpen(true);
		execute();
	};

	const activeError = serverError ?? (hasSubmittedThisOpen ? actionError : null);

	return (
		<>
			<Button
				type="button"
				variant="destructive"
				size={size}
				onClick={handleOpen}
				aria-label={`Delete ${categoryName}`}
				className={cn(className)}>
				<Trash2 className="size-3.5" aria-hidden="true" />
				<span>Delete</span>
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
								Delete Category
							</h3>
							<p id={descriptionId} className="text-sm text-muted-foreground">
								Are you sure you want to delete &ldquo;{categoryName}&rdquo;?
								Categories with attached issues cannot be deleted.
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

					{activeError && (
						<div
							role="alert"
							className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
							<AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							<span>{activeError}</span>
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
							variant="destructive"
							onClick={handleConfirmDelete}
							disabled={isPending}>
							{isPending && (
								<Loader2 className="size-4 animate-spin" aria-hidden="true" />
							)}
							<span>{isPending ? "Deleting..." : "Confirm Delete"}</span>
						</Button>
					</div>
				</div>
			</dialog>
		</>
	);
}
