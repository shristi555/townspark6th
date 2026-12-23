"use client";

import { zIssueInsertBody } from "@api/generated/zod.gen";
import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import { ImagePicker } from "@/components/inputs/image/image-picker";
import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import { DEFAULT_LOCATION, LocationInput } from "@/components/inputs/location-input";
import { SelectInput } from "@/components/inputs/select-input";
import { TextAreaInput } from "@/components/inputs/text-area-input";
import { Button } from "@/components/ui/button";
import { IssuesService } from "@/lib/services/issue-service";
import { cn } from "@/lib/utils";

type ReportIssueFormValues = z.infer<typeof zIssueInsertBody>;

export interface ReportIssueFormProps {
	categories: readonly IssueCategory[];
	className?: string;
}

export function ReportIssueForm({ categories, className }: ReportIssueFormProps) {
	const router = useRouter();

	const form = useForm<ReportIssueFormValues>({
		resolver: zodResolver(zIssueInsertBody),
		defaultValues: {
			name: "",
			description: "",
			categoryId: "",
			location: DEFAULT_LOCATION,
			images: [],
		},
	});

	const categorySelectMap = useMemo(() => {
		const map: Record<string, string> = {};
		for (const category of categories) {
			map[category.name] = category.id;
		}
		return map;
	}, [categories]);

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			const payload = {
				name: data.name,
				description: data.description,
				categoryId: data.categoryId,
				location: data.location as LatLong,
				images: data.images,
			} as IssueInsertBody;

			return await IssuesService.create(payload);
		},
		onSuccess: (created) => {
			toast.success("Issue reported successfully!");
			if ("id" in created) {
				router.push(`/issues/${created.id}`);
			}
			router.refresh();
		},
	});

	const rootErrorMessage = serverError ?? form.formState.errors.root?.message;
	const hasCategories = categories.length > 0;

	return (
		<FormProvider {...form}>
			<form
				onSubmit={execute}
				noValidate
				className={cn("flex flex-col gap-6", className)}>
				{rootErrorMessage && (
					<div
						role="alert"
						className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive">
						<AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						<span>{rootErrorMessage}</span>
					</div>
				)}

				{!hasCategories && (
					<div
						role="status"
						className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
						<AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						<span>
							No issue categories are currently available. Please try again later once
							categories are configured.
						</span>
					</div>
				)}

				<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
					{/* Left Column: Issue Details + Photos */}
					<div className="flex flex-col gap-6 lg:col-span-7">
						<section className="flex flex-col gap-5 rounded-xl border border-light-outline bg-light-surface-container p-5 shadow-(--shadow-card) dark:border-dark-outline dark:bg-dark-surface-container sm:p-6">
							<div className="flex flex-col gap-1">
								<h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
									Issue Details
								</h2>
								<p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
									Provide a clear title, select the relevant category, and
									describe the problem in detail.
								</p>
							</div>

							<TextInput
								name="name"
								control={form.control}
								label="Issue Title"
								placeholder="e.g. Deep pothole near Jawalakhel Chowk"
								maxLength={200}
								showClearIcon
							/>

							<SelectInput
								name="categoryId"
								control={form.control}
								label="Category"
								selectMap={categorySelectMap}
								placeholder={
									hasCategories
										? "Select a category"
										: "No categories available"
								}
								showSearchBar={categories.length > 5}
								searchPlaceholder="Search categories..."
								emptyMessage="No matching categories"
								disabled={!hasCategories}
								className="w-full"
							/>

							<TextAreaInput
								name="description"
								control={form.control}
								label="Description"
								rows={6}
								placeholder="Describe what is wrong, how long it has been there, severity, and any nearby landmarks..."
								description="Provide at least 100 characters so municipal teams can locate and assess the issue."
							/>
						</section>

						<section className="flex flex-col gap-4 rounded-xl border border-light-outline bg-light-surface-container p-5 shadow-(--shadow-card) dark:border-dark-outline dark:bg-dark-surface-container sm:p-6">
							<div className="flex flex-col gap-1">
								<h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
									Evidence Photos
								</h2>
								<p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
									Clear photos help verify the issue and speed up resolution.
								</p>
							</div>

							<ImagePicker
								name="images"
								control={form.control}
								label="Issue Photos"
								multiple
								description="Upload one or more photos (JPG, PNG, WEBP, GIF, AVIF, or HEIC)."
							/>
						</section>
					</div>

					{/* Right Column: Location Picker + Submit Action */}
					<div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:col-span-5">
						<LocationInput
							name="location"
							control={form.control}
							autoLocate
							fallbackLatLng={DEFAULT_LOCATION}
							heading="Pinpoint Exact Location"
							description="Tap the map, drag the pin, search a place, or use your current GPS location."
						/>

						<section className="flex flex-col gap-3 rounded-xl border border-light-outline bg-light-surface-container p-5 shadow-(--shadow-card) dark:border-dark-outline dark:bg-dark-surface-container">
							<Button
								type="submit"
								disabled={isPending || !hasCategories}
								className="h-12 w-full cursor-pointer rounded-xl text-base font-semibold">
								{isPending ? (
									<>
										<Loader2
											className="mr-2 size-4 animate-spin"
											aria-hidden="true"
										/>
										Submitting Issue...
									</>
								) : (
									<>
										<Send className="mr-2 size-4" aria-hidden="true" />
										Submit Issue Report
									</>
								)}
							</Button>
							<p className="text-center font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
								Your report will be published publicly for community tracking and
								municipal review.
							</p>
						</section>
					</div>
				</div>
			</form>
		</FormProvider>
	);
}

export default ReportIssueForm;
