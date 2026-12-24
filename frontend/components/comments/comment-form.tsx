"use client";

import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zIssueCommentInsertBody } from "@models";
import { AlertCircle, Loader2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import { TextAreaInput } from "@/components/inputs/text-area-input";
import { Button } from "@/components/ui/button";
import { CommentsService } from "@/lib/services/comments-service";
import { cn } from "@/lib/utils";

type CommentFormInput = z.input<typeof zIssueCommentInsertBody>;
type CommentFormOutput = z.output<typeof zIssueCommentInsertBody>;

export interface CommentFormProps {
	issueId: string;
	className?: string;
}

export function CommentForm({ issueId, className }: CommentFormProps) {
	const router = useRouter();

	const form = useForm<CommentFormInput, unknown, CommentFormOutput>({
		resolver: zodResolver(zIssueCommentInsertBody),
		defaultValues: {
			issueId,
			parentId: null,
			body: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			return await CommentsService.create({
				issueId,
				parentId: null,
				body: data.body.trim(),
			});
		},
		onSuccess: () => {
			toast.success("Comment posted");
			form.reset({ issueId, parentId: null, body: "" });
			router.refresh();
		},
	});

	const rootErrorMessage = serverError ?? form.formState.errors.root?.message;

	return (
		<FormProvider {...form}>
			<form onSubmit={execute} noValidate className={cn("flex flex-col gap-3", className)}>
				{rootErrorMessage && (
					<div
						role="alert"
						className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive">
						<AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						<span>{rootErrorMessage}</span>
					</div>
				)}

				<TextAreaInput
					name="body"
					control={form.control}
					label="Add a comment"
					rows={3}
					placeholder="Share an update, observation, or question about this issue..."
					disabled={isPending}
				/>

				<div className="flex justify-end">
					<Button type="submit" disabled={isPending} className="cursor-pointer">
						{isPending ? (
							<>
								<Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
								Posting...
							</>
						) : (
							<>
								<Send className="mr-2 size-4" aria-hidden="true" />
								Post Comment
							</>
						)}
					</Button>
				</div>
			</form>
		</FormProvider>
	);
}

export default CommentForm;
