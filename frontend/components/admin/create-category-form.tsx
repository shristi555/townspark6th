"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zIssueCategoryInsertBody } from "@models";
import { AlertCircle, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { Button } from "@/components/ui/button";
import { CategoriesService } from "@/lib/services/categories-service";

type CreateCategoryFormValues = z.infer<typeof zIssueCategoryInsertBody>;

export function CreateCategoryForm() {
	const router = useRouter();

	const form = useForm<CreateCategoryFormValues>({
		resolver: zodResolver(zIssueCategoryInsertBody),
		defaultValues: {
			name: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => await CategoriesService.create(data),
		onSuccess: () => {
			toast.success("Category created successfully.");
			router.push("/admin/categories");
			router.refresh();
		},
	});

	const rootErrorMessage = serverError ?? form.formState.errors.root?.message;

	return (
		<FormProvider {...form}>
			<form onSubmit={execute} noValidate className="flex flex-col gap-5">
				{rootErrorMessage && (
					<div
						role="alert"
						className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive">
						<AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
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

				<div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
					<Link
						href="/admin/categories"
						className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
						Cancel
					</Link>
					<Button type="submit" disabled={isPending} className="h-10 px-4">
						{isPending ? (
							<Loader2 className="size-4 animate-spin" aria-hidden="true" />
						) : (
							<Plus className="size-4" aria-hidden="true" />
						)}
						<span>{isPending ? "Creating..." : "Create Category"}</span>
					</Button>
				</div>
			</form>
		</FormProvider>
	);
}
