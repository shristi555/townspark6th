"use client";

import { useEdenAction } from "@api/hooks/use-eden-action";
import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zIssueCommentInsertBody } from "@models";
import { useAuth } from "@providers/auth-provider";
import { AlertCircle, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import type * as z from "zod";

import TextInput from "@/components/inputs/keyboard-inputs/text-input";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CommentsService } from "@/lib/services/comments-service";

type CommentFormInput = z.input<typeof zIssueCommentInsertBody>;
type CommentFormOutput = z.output<typeof zIssueCommentInsertBody>;

interface CommentDeleteButtonProps {
	commentId: string;
}

export function CommentDeleteButton({ commentId }: CommentDeleteButtonProps) {
	const router = useRouter();
	const [open, setOpen] = useState(false);

	const { isPending, execute } = useEdenAction({
		action: async () => await CommentsService.delete(commentId),
		onSuccess: () => {
			setOpen(false);
			toast.success("Comment deleted");
			router.refresh();
		},
		label: "Delete Comment",
	});

	return (
		<AlertDialog open={open} onOpenChange={setOpen}>
			<AlertDialogTrigger
				disabled={isPending}
				aria-label="Delete comment"
				title="Delete comment"
				className="shrink-0 cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive">
				<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
			</AlertDialogTrigger>

			<AlertDialogContent size="sm">
				<AlertDialogHeader>
					<AlertDialogTitle>Delete comment?</AlertDialogTitle>
					<AlertDialogDescription>
						This action cannot be undone. Any replies to this comment will also be
						removed.
					</AlertDialogDescription>
				</AlertDialogHeader>

				<AlertDialogFooter>
					<AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						disabled={isPending}
						onClick={() => execute()}>
						{isPending ? (
							<>
								<Loader2
									className="mr-1.5 size-3.5 animate-spin"
									aria-hidden="true"
								/>
								Deleting...
							</>
						) : (
							"Delete"
						)}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

interface CommentReplyBarProps {
	parentId: string;
	issueId: string;
}

export function CommentReplyBar({ parentId, issueId }: CommentReplyBarProps) {
	const router = useRouter();
	const [isOpen, setIsOpen] = useState(false);
	const { user } = useAuth();

	const form = useForm<CommentFormInput, unknown, CommentFormOutput>({
		resolver: zodResolver(zIssueCommentInsertBody),
		defaultValues: {
			issueId,
			parentId,
			body: "",
		},
	});

	const { execute, isPending, serverError } = useEdenForm({
		form,
		onSubmit: async (data) => {
			return await CommentsService.create({
				issueId,
				parentId,
				body: data.body.trim(),
			});
		},
		onSuccess: () => {
			toast.success("Reply posted");
			form.reset({ issueId, parentId, body: "" });
			setIsOpen(false);
			router.refresh();
		},
	});

	if (!user.isLoggedIn()) {
		return null;
	}

	const rootErrorMessage = serverError ?? form.formState.errors.root?.message;

	function handleCancel() {
		form.reset({ issueId, parentId, body: "" });
		setIsOpen(false);
	}

	return (
		<div className="mt-1.5 flex flex-col gap-2">
			<div className="flex items-center gap-3">
				<button
					type="button"
					aria-expanded={isOpen}
					onClick={() => setIsOpen((prev) => !prev)}
					className="cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
					Reply
				</button>
			</div>

			{isOpen && (
				<FormProvider {...form}>
					<form onSubmit={execute} noValidate className="flex flex-col gap-2 pt-1.5">
						{rootErrorMessage && (
							<div
								role="alert"
								className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
								<AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
								<span>{rootErrorMessage}</span>
							</div>
						)}

						<div className="flex flex-col gap-2 sm:flex-row sm:items-start">
							<div className="min-w-0 flex-1">
								<TextInput
									name="body"
									control={form.control}
									aria-label="Write a reply"
									placeholder="Write a reply..."
									autoFocus
									disabled={isPending}
								/>
							</div>

							<div className="flex shrink-0 items-center justify-end gap-1.5">
								<Button
									type="button"
									variant="ghost"
									size="sm"
									disabled={isPending}
									onClick={handleCancel}>
									Cancel
								</Button>
								<Button type="submit" size="sm" disabled={isPending}>
									{isPending ? (
										<>
											<Loader2
												className="mr-1.5 size-3.5 animate-spin"
												aria-hidden="true"
											/>
											Posting...
										</>
									) : (
										"Reply"
									)}
								</Button>
							</div>
						</div>
					</form>
				</FormProvider>
			)}
		</div>
	);
}
