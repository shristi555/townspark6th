"use client";

import { type EdenResponseFormat } from "@api/client";
import { zBackendErrorFormat } from "@api/generated/zod.gen";
import { type BaseSyntheticEvent, useCallback, useRef } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

export interface UseEdenFormProps<
	TFieldValues extends FieldValues,
	TData,
	TContext = unknown,
	TTransformedValues extends FieldValues = TFieldValues,
> {
	form: UseFormReturn<TFieldValues, TContext, TTransformedValues>;
	onSubmit: (data: TTransformedValues) => Promise<EdenResponseFormat<TData>>;
	onSuccess?: (data: TData) => void | Promise<void>;
	onError?: (error: BackendErrorFormat) => void | Promise<void>;
}

const FALLBACK_MESSAGE = "An unexpected error occurred. Please try again.";

export function useEdenForm<
	TFieldValues extends FieldValues,
	TData,
	TContext = unknown,
	TTransformedValues extends FieldValues = TFieldValues,
>({
	form,
	onSubmit,
	onSuccess,
	onError,
}: UseEdenFormProps<TFieldValues, TData, TContext, TTransformedValues>) {
	const inFlightRef = useRef(false);
	const handlersRef = useRef({ onSubmit, onSuccess, onError });
	handlersRef.current = { onSubmit, onSuccess, onError };

	const clearServerError = useCallback(() => form.clearErrors("root.serverError"), [form]);

	const submit = useCallback(
		async (values: TTransformedValues) => {
			if (inFlightRef.current) return;
			inFlightRef.current = true;

			try {
				const result = await handlersRef.current.onSubmit(values);

				if (result.error === null) {
					await handlersRef.current.onSuccess?.(result.data!);
					return;
				}

				const parsed = zBackendErrorFormat.safeParse(result.error.value);
				const error: BackendErrorFormat = parsed.success
					? parsed.data
					: { message: FALLBACK_MESSAGE, validationErrors: [] };

				const rootMessages: string[] = [];
				let focused = false;

				for (const { name, message, type } of error.validationErrors) {
					if (name === "root" || name.startsWith("root.")) {
						rootMessages.push(message);
						continue;
					}

					form.setError(
						name as Path<TFieldValues>,
						{ type: type ?? "server", message },
						{ shouldFocus: !focused },
					);
					focused = true;
				}

				if (rootMessages.length > 0 || error.validationErrors.length === 0) {
					form.setError("root.serverError", {
						type: "server",
						message: rootMessages.length > 0 ? rootMessages.join(". ") : error.message,
					});
				}

				toast.error(error.message);
				await handlersRef.current.onError?.(error);
			} catch {
				form.setError("root.serverError", { type: "server", message: FALLBACK_MESSAGE });
				toast.error(FALLBACK_MESSAGE);
			} finally {
				inFlightRef.current = false;
			}
		},
		[form],
	);

	const execute = useCallback(
		(event?: BaseSyntheticEvent) => void form.handleSubmit(submit)(event),
		[form, submit],
	);

	return {
		execute,
		isPending: form.formState.isSubmitting,
		serverError: form.formState.errors.root?.serverError?.message ?? null,
		clearServerError,
	};
}
