"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zIssueProgressInsertBody } from "@models";
import { AlertCircle, Loader2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ImagePicker } from "@/components/inputs/image/image-picker";
import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import RHFSelect from "@/components/inputs/select-input/rhf-select";
import { TextAreaInput } from "@/components/inputs/text-area-input";
import { Button } from "@/components/ui/button";
import { IssueProgressService } from "@/lib/services/issue-progress-service";
import { cn } from "@/lib/utils";

const progressFormSchema = zIssueProgressInsertBody.extend({
	title: zIssueProgressInsertBody.shape.title
		.trim()
		.min(1, "Please enter a title for the progress update"),
	description: zIssueProgressInsertBody.shape.description
		.trim()
		.min(1, "Please describe what has changed"),
	proofImages: zIssueProgressInsertBody.shape.proofImages.or(z.array(z.file()).max(0)),
});

type ProgressFormInput = z.input<typeof progressFormSchema>;
type ProgressFormOutput = z.output<typeof progressFormSchema>;

const STATUS_SELECT_MAP = {
	Pending: "pending",
	"In Progress": "in_progress",
	Resolved: "resolved",
} as const satisfies Record<string, IssueStatus>;

export interface IssueProgressFormProps {
	issueId: string;
	currentStatus: IssueStatus;
	isAutoApproved: boolean;
	className?: string;
}

export function IssueProgressForm({
	issueId,
	currentStatus,
	isAutoApproved,
	className,
}: IssueProgressFormProps) {
	const router = useRouter();

	const form = useForm<ProgressFormInput, unknown, ProgressFormOutput>({
		resolver: zodResolver(progressFormSchema),
		defaultValues: {
			issueId,
			title: "",
			description: "",
			newStatus: currentStatus,
			proofImages: undefined,
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			const payload: IssueProgressInsertBody = {
				issueId: data.issueId,
				title: data.title,
				description: data.description,
				newStatus: data.newStatus,
				proofImages:
					data.proofImages && data.proofImages.length > 0 ? data.proofImages : undefined,
			};
			return await IssueProgressService.create(payload);
		},
		onSuccess: (created) => {
			if ("review" in created && created.review === "approved") {
				toast.success("Progress update published!");
			} else {
				toast.success("Progress update submitted for admin review!");
			}
			router.push(`/issues/${issueId}`);
			router.refresh();
		},
	});

	const rootErrorMessage = serverError ?? form.formState.errors.root?.message;

	return (
		<FormProvider {...form}>
			<form onSubmit={execute} noValidate className={cn("flex flex-col gap-6", className)}>
				{rootErrorMessage && (
					<div
						role="alert"
						className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive">
						<AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						<span>{rootErrorMessage}</span>
					</div>
				)}

				<section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
					<div className="flex flex-col gap-1">
						<h2 className="text-base font-semibold text-foreground">Update Details</h2>
						<p className="text-sm text-muted-foreground">
							Summarize the progress made and select the updated status for this
							issue.
						</p>
					</div>

					<TextInput
						name="title"
						control={form.control}
						label="Update Title"
						placeholder="e.g. Repair crew started filling the pothole"
						maxLength={200}
						showClearIcon
					/>

					<RHFSelect
						name="newStatus"
						control={form.control}
						label="New Issue Status"
						selectMap={STATUS_SELECT_MAP}
						placeholder="Select updated status"
						className="w-full"
					/>

					<TextAreaInput
						name="description"
						control={form.control}
						label="Description"
						rows={5}
						placeholder="Describe the current situation, work completed, or verification details..."
					/>
				</section>

				<section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
					<div className="flex flex-col gap-1">
						<h2 className="text-base font-semibold text-foreground">
							Proof Photos (Optional)
						</h2>
						<p className="text-sm text-muted-foreground">
							Attach photos showing the current state of the issue to help verify this
							update.
						</p>
					</div>

					<ImagePicker
						name="proofImages"
						control={form.control}
						label="Proof Images"
						multiple
						description="Upload up to 10 photos (JPG, PNG, WEBP, AVIF, or HEIC)."
					/>
				</section>

				<section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card)">
					<Button
						type="submit"
						disabled={isPending}
						className="h-12 w-full cursor-pointer rounded-xl text-base font-semibold">
						{isPending ? (
							<>
								<Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
								Submitting Update...
							</>
						) : (
							<>
								<Send className="mr-2 size-4" aria-hidden="true" />
								{isAutoApproved
									? "Publish Progress Update"
									: "Submit Update Request"}
							</>
						)}
					</Button>
					<p className="text-center text-xs text-muted-foreground">
						{isAutoApproved
							? "As the reporter or an admin, this update will publish immediately and update the issue status."
							: "Your update request will be reviewed by an admin before it is published."}
					</p>
				</section>
			</form>
		</FormProvider>
	);
}

export default IssueProgressForm;
