"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zIssueCategoryInsertBody } from "@models";
import { AlertCircle, Loader2, Pencil, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { Button } from "@/components/ui/button";
import { CategoriesService } from "@/lib/services/categories-service";
import { cn } from "@/lib/utils";

type EditCategoryFormValues = z.infer<typeof zIssueCategoryInsertBody>;

export interface EditCategoryDialogButtonProps {
	categoryId: string;
	currentName: string;
	size?: "sm" | "default";
	className?: string;
}

export function EditCategoryDialogButton({
	categoryId,
	currentName,
	size = "default",
	className,
}: EditCategoryDialogButtonProps) {
	const router = useRouter();
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const descriptionId = useId();

	const form = useForm<EditCategoryFormValues>({
		resolver: zodResolver(zIssueCategoryInsertBody),
		defaultValues: {
			name: currentName,
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) =>
			await CategoriesService.update(categoryId, {
				name: data.name,
			}),
		onSuccess: () => {
			toast.success("Category updated successfully.");
			dialogRef.current?.close();
			router.refresh();
		},
	});

	const handleOpen = () => {
		if (!dialogRef.current?.open) {
			form.reset({ name: currentName });
			dialogRef.current?.showModal();
		}
	};

	const handleCloseButton = () => {
		if (isPending) return;
		dialogRef.current?.close();
	};

	const handleDialogClose = () => {
		form.reset({ name: currentName });
	};

	const handleDialogCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
		if (isPending) {
			event.preventDefault();
		}
	};

	const rootErrorMessage = serverError ?? form.formState.errors.root?.message;

	return (
		<>
			<Button
				type="button"
				variant="outline"
				size={size}
				onClick={handleOpen}
				aria-label={`Edit ${currentName}`}
				className={cn(className)}>
				<Pencil className="size-3.5" aria-hidden="true" />
				<span>Edit</span>
			</Button>

			<dialog
				ref={dialogRef}
				aria-labelledby={titleId}
				aria-describedby={descriptionId}
				onCancel={handleDialogCancel}
				onClose={handleDialogClose}
				className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-black/50 backdrop:backdrop-blur-xs">
				<FormProvider {...form}>
					<form onSubmit={execute} noValidate className="flex flex-col gap-4 p-5 sm:p-6">
						<div className="flex items-start justify-between gap-3">
							<div className="flex flex-col gap-1">
								<h3
									id={titleId}
									className="text-lg font-bold tracking-tight text-foreground">
									Edit Category
								</h3>
								<p id={descriptionId} className="text-sm text-muted-foreground">
									Update the display name for this civic issue category.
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

						{rootErrorMessage && (
							<div
								role="alert"
								className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
								<AlertCircle
									className="mt-0.5 size-4 shrink-0"
									aria-hidden="true"
								/>
								<span>{rootErrorMessage}</span>
							</div>
						)}

						<TextInput
							name="name"
							control={form.control}
							label="Category Name"
							placeholder="e.g. Roads & Potholes"
							maxLength={100}
							showClearIcon
						/>

						<div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
							<Button
								type="button"
								variant="outline"
								onClick={handleCloseButton}
								disabled={isPending}>
								Cancel
							</Button>
							<Button type="submit" disabled={isPending}>
								{isPending && (
									<Loader2 className="size-4 animate-spin" aria-hidden="true" />
								)}
								<span>{isPending ? "Saving..." : "Save Changes"}</span>
							</Button>
						</div>
					</form>
				</FormProvider>
			</dialog>
		</>
	);
}
