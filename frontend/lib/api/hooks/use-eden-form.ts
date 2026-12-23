"use client";

import { type EdenResponseFormat, encodeNormalBackendError } from "@api/client";
import { type BaseSyntheticEvent, useCallback, useRef, useState, useTransition } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

export interface UseEdenFormProps<
	TFieldValues extends FieldValues,
	TData,
	TContext = unknown,
	TTransformedValues extends FieldValues = TFieldValues,
> {
	/** The initialized React Hook Form instance */
	form: UseFormReturn<TFieldValues, TContext, TTransformedValues>;

	/** Service layer call returning a consistent EdenResponseFormat */
	onSubmit: (data: TTransformedValues) => Promise<EdenResponseFormat<TData>>;

	/** Triggered only if the server returns no error */
	onSuccess?: (data: TData) => void | Promise<void>;

	/** Triggered if the server returns a handled error (toast is already shown) */
	onError?: (error: BackendErrorFormat) => void | Promise<void>;

	/** Optional form label for structured error logging */
	label?: string;
}

export interface UseEdenFormReturn {
	/** Pass directly to `<form onSubmit={execute}>` */
	execute: (event?: BaseSyntheticEvent) => void;
	/** True while the submission and `onSuccess` transition are running */
	isPending: boolean;
	/** Non-422 server error message for inline form banners, if needed */
	serverError: BackendErrorFormat | null;
	/** Clears `serverError` and RHF's `root.serverError` */
	clearServerError: () => void;
}

function normalizeFieldPath(rawPath: string): string {
	return rawPath.replace(/^\/+/, "").replaceAll("/", ".");
}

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
	label,
}: UseEdenFormProps<TFieldValues, TData, TContext, TTransformedValues>): UseEdenFormReturn {
	const [isPending, startTransition] = useTransition();
	const [serverError, setServerError] = useState<BackendErrorFormat | null>(null);
	const inFlightRef = useRef(false);

	// Keep latest callbacks in a ref so `execute` stays referentially stable
	const callbacksRef = useRef({ onSubmit, onSuccess, onError, label });
	callbacksRef.current = { onSubmit, onSuccess, onError, label };

	const clearServerError = useCallback(() => {
		setServerError(null);
		form.clearErrors("root.serverError");
	}, [form]);

	const runSubmission = useCallback(
		async (values: TTransformedValues) => {
			if (inFlightRef.current) return;
			inFlightRef.current = true;

			setServerError(null);
			form.clearErrors("root.serverError");

			try {
				const result = await callbacksRef.current.onSubmit(values);

				if (result.error === null) {
					await callbacksRef.current.onSuccess?.(result.data!);
					return;
				}

				for (const error of result.error.value.validationErrors) {
					const normalized = normalizeFieldPath(error.name);
					form.setError(normalized as Path<TFieldValues>, {
						type: error.type ?? "server",
						message: error.message,
					});
				}
				toast.error(`Validation Error: ${result.error.value.message}`);
				console.log(result.error.value.validationErrors);
				await callbacksRef.current.onError?.(result.error.value!);

				setServerError(encodeNormalBackendError(result.error.value.message));
				form.setError("root.serverError", {
					type: "server",
					message: result.error.value.message,
				});
				toast.error(result.error.value.message);
				console.error(
					`[${callbacksRef.current.label ?? "useEdenForm"}] Server validation error: ${result.error.value.message}`,
					result.error.value,
				);
				await callbacksRef.current.onError?.(result.error.value);
			} catch (error) {
				const errMessage = error instanceof Error ? error.message : String(error);
				const prefix = callbacksRef.current.label ? `[${callbacksRef.current.label}] ` : "";

				console.error(`${prefix}Unexpected submission error: ${errMessage}`, error);
				toast.error("An unexpected error occurred. Please try again.");
			} finally {
				inFlightRef.current = false;
			}
		},
		[form],
	);

	const execute = useCallback(
		(event?: BaseSyntheticEvent) =>
			void form.handleSubmit(
				(values) =>
					new Promise<void>((resolve) => {
						startTransition(async () => {
							try {
								await runSubmission(values);
							} finally {
								resolve();
							}
						});
					}),
			)(event),
		[form, runSubmission],
	);

	return {
		execute,
		isPending,
		serverError,
		clearServerError,
	};
}
