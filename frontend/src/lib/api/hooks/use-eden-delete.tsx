"use client";

import type { EdenResponseFormat } from "@api/client";
import { zodResolver } from "@hookform/resolvers/zod";
import { type FormEventHandler, type ReactNode, useCallback, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import TextAreaInput from "@/components/inputs/text-area-input";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import { zAdminDeleteRequest } from "../generated/zod.gen";
import { useEdenAction } from "./use-eden-action";
import { useEdenForm } from "./use-eden-form";

interface BaseDeleteDialogProps<TData> {
	onSuccess?: (data: TData) => void | Promise<void>;
	onError?: (error: BackendErrorFormat) => void | Promise<void>;
	label?: string;
	dialogTitle?: string;
	dialogDescription?: string;
	confirmLabel?: string;
}

export interface UseDeleteActionProps<
	TArgs extends unknown[],
	TData = DeleteResponse,
> extends BaseDeleteDialogProps<TData> {
	action: (...args: TArgs) => Promise<EdenResponseFormat<TData>>;
}

export interface UseAdminDeleteActionProps<
	TArgs extends unknown[],
	TData = DeleteResponse,
> extends BaseDeleteDialogProps<TData> {
	/**
	 * Receives the validated `{ reason }` body first, followed by whatever arguments
	 * were passed to `execute(...args)` (e.g. `id: string`).
	 */
	action: (body: AdminDeleteRequest, ...args: TArgs) => Promise<EdenResponseFormat<TData>>;
}

function useDeleteDialogState<TArgs extends unknown[]>() {
	const [isOpen, setIsOpen] = useState(false);
	const pendingArgsRef = useRef<TArgs | null>(null);

	const open = useCallback((...args: TArgs) => {
		pendingArgsRef.current = args;
		setIsOpen(true);
	}, []);

	const close = useCallback(() => {
		setIsOpen(false);
		pendingArgsRef.current = null;
	}, []);

	return { isOpen, pendingArgsRef, open, close };
}

interface DeleteDialogShellProps {
	open: boolean;
	isPending: boolean;
	title: string;
	description: string;
	confirmLabel: string;
	onClose: () => void;
	onConfirm?: () => void;
	onSubmit?: FormEventHandler<HTMLFormElement>;
	children?: ReactNode;
}

function DeleteDialogShell({
	open,
	isPending,
	title,
	description,
	confirmLabel,
	onClose,
	onConfirm,
	onSubmit,
	children,
}: DeleteDialogShellProps) {
	const footer = (
		<AlertDialogFooter>
			<AlertDialogCancel
				type="button"
				onClick={onClose}
				disabled={isPending}
				size={undefined}
				variant={undefined}>
				Cancel
			</AlertDialogCancel>
			<Button
				type={onSubmit ? "submit" : "button"}
				variant="destructive"
				disabled={isPending}
				onClick={onSubmit ? undefined : onConfirm}>
				{isPending ? "Deleting..." : confirmLabel}
			</Button>
		</AlertDialogFooter>
	);

	return (
		<AlertDialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen && !isPending) onClose();
			}}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>

				{onSubmit ? (
					<form onSubmit={onSubmit} className="flex flex-col gap-4">
						{children}
						{footer}
					</form>
				) : (
					<>
						{children}
						{footer}
					</>
				)}
			</AlertDialogContent>
		</AlertDialog>
	);
}

export function useDeleteAction<TArgs extends unknown[] = [id: string], TData = DeleteResponse>({
	action,
	onSuccess,
	onError,
	label = "Delete Action",
	dialogTitle = "Are you absolutely sure?",
	dialogDescription = "This action cannot be undone. This will permanently delete the record.",
	confirmLabel = "Delete",
}: UseDeleteActionProps<TArgs, TData>) {
	const { isOpen, pendingArgsRef, open, close } = useDeleteDialogState<TArgs>();

	const {
		isPending,
		execute: runAction,
		error,
	} = useEdenAction({
		action,
		label,
		onSuccess: async (data) => {
			close();
			await onSuccess?.(data);
		},
		onError,
	});

	const handleConfirm = useCallback(() => {
		const args = pendingArgsRef.current;
		if (!args) return;
		runAction(...args);
	}, [pendingArgsRef, runAction]);

	const dialog: ReactNode = (
		<DeleteDialogShell
			open={isOpen}
			isPending={isPending}
			title={dialogTitle}
			description={dialogDescription}
			confirmLabel={confirmLabel}
			onClose={close}
			onConfirm={handleConfirm}
		/>
	);

	return {
		execute: open,
		isPending,
		isDialogOpen: isOpen,
		error,
		dialog,
	};
}

export function useAdminDeleteAction<
	TArgs extends unknown[] = [id: string],
	TData = DeleteResponse,
>({
	action,
	onSuccess,
	onError,
	label = "Admin Delete Action",
	dialogTitle = "Are you absolutely sure?",
	dialogDescription = "This action cannot be undone. Please provide a mandatory reason (min 20 chars) for this deletion.",
	confirmLabel = "Delete",
}: UseAdminDeleteActionProps<TArgs, TData>) {
	const { isOpen, pendingArgsRef, open, close } = useDeleteDialogState<TArgs>();

	const form = useForm<AdminDeleteRequest>({
		resolver: zodResolver(zAdminDeleteRequest),
		defaultValues: { reason: "" },
	});

	const closeAndReset = useCallback(() => {
		close();
		form.reset();
	}, [close, form]);

	const {
		execute: submitForm,
		isPending,
		serverError,
	} = useEdenForm<AdminDeleteRequest, TData>({
		form,
		label,
		onSubmit: async (body) => {
			const args = pendingArgsRef.current;
			if (!args) {
				throw new Error("Delete action triggered without target arguments.");
			}
			return action(body, ...args);
		},
		onSuccess: async (data) => {
			closeAndReset();
			await onSuccess?.(data);
		},
		onError: async (err) => {
			await onError?.(err);
		},
	});

	const dialog: ReactNode = (
		<FormProvider {...form}>
			<DeleteDialogShell
				open={isOpen}
				isPending={isPending}
				title={dialogTitle}
				description={dialogDescription}
				confirmLabel={confirmLabel}
				onClose={closeAndReset}
				onSubmit={submitForm}>
				<TextAreaInput
					control={form.control}
					name="reason"
					placeholder="Enter reason for deletion (min 10 characters)..."
					maxLength={100}
					label="Reason for deletion"
				/>
			</DeleteDialogShell>
		</FormProvider>
	);

	return {
		execute: open,
		isPending,
		isDialogOpen: isOpen,
		error: serverError,
		dialog,
	};
}
