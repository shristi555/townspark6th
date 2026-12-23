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
	/** Server error payload for inline form banners, if needed */
	serverError: BackendErrorFormat | null;
	/** Clears `serverError` and RHF's `root.serverError` */
	clearServerError: () => void;
}

const LEADING_SLASHES_REGEX = /^\/+/;
const ARRAY_BRACKET_REGEX = /\[(\d+)\]/g;

/**
 * Converts OpenAPI / RFC 6901 JSON Pointer paths (e.g. "/wards/0/name")
 * or bracket paths (e.g. "wards[0].name") into React Hook Form dot-paths ("wards.0.name").
 */
function normalizeFieldPath(rawPath: string | undefined): string {
	if (!rawPath) return "root";

	const trimmed = rawPath.trim();
	if (!trimmed || trimmed === "/") return "root";

	if (trimmed.includes("/")) {
		const segments = trimmed
			.replace(LEADING_SLASHES_REGEX, "")
			.split("/")
			.filter((segment) => segment.length > 0)
			.map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"));

		return segments.length > 0 ? segments.join(".") : "root";
	}

	const normalized = trimmed.replace(ARRAY_BRACKET_REGEX, ".$1").replace(/^\.+|\.+$/g, "");
	return normalized || "root";
}

/**
 * Checks whether a dot-separated RHF path exists in the current form values object.
 */
function hasFormField(values: unknown, path: string): boolean {
	if (!values || typeof values !== "object") return false;
	const segments = path.split(".");
	let current: unknown = values;

	for (const segment of segments) {
		if (current === null || current === undefined || typeof current !== "object") {
			return false;
		}
		if (!(segment in (current as Record<string, unknown>))) {
			return false;
		}
		current = (current as Record<string, unknown>)[segment];
	}

	return true;
}

function isFieldErrorLike(item: unknown): item is FieldError {
	return (
		typeof item === "object" &&
		item !== null &&
		"name" in item &&
		typeof (item as Record<string, unknown>).name === "string" &&
		"message" in item &&
		typeof (item as Record<string, unknown>).message === "string"
	);
}

/**
 * Defensively normalizes any Eden error value (BackendErrorFormat, raw Elysia 422 JSON,
 * stringified JSON, or plain string) so `useEdenForm` never crashes or silently drops errors.
 */
function normalizeEdenErrorValue(rawValue: unknown): BackendErrorFormat {
	let parsed: unknown = rawValue;

	if (typeof rawValue === "string") {
		const trimmed = rawValue.trim();
		if (trimmed.startsWith("{")) {
			try {
				parsed = JSON.parse(trimmed);
			} catch {
				return encodeNormalBackendError(trimmed);
			}
		} else {
			return encodeNormalBackendError(trimmed || undefined);
		}
	}

	if (parsed && typeof parsed === "object") {
		const obj = parsed as Record<string, unknown>;

		// Standard BackendErrorFormat: { message, validationErrors }
		if (typeof obj.message === "string") {
			const validationErrors = Array.isArray(obj.validationErrors)
				? obj.validationErrors.filter(isFieldErrorLike)
				: [];

			// Fallback for raw Elysia 422 payload: { type: "validation", property, summary, message, errors }
			if (validationErrors.length === 0 && obj.type === "validation") {
				const rawErrors = Array.isArray(obj.errors) ? obj.errors : [obj];
				const extracted: FieldError[] = [];

				for (const item of rawErrors) {
					if (!item || typeof item !== "object") continue;
					const entry = item as Record<string, unknown>;
					const rawPath =
						typeof entry.path === "string"
							? entry.path
							: typeof entry.property === "string"
								? entry.property
								: "";
					const msg =
						typeof entry.summary === "string" && entry.summary.trim()
							? entry.summary.trim()
							: typeof entry.message === "string" && entry.message.trim()
								? entry.message.trim()
								: "Invalid value";

					extracted.push({
						name: normalizeFieldPath(rawPath),
						message: msg,
						originalPath: rawPath || undefined,
					});
				}

				return {
					message:
						typeof obj.summary === "string" && obj.summary.trim()
							? obj.summary.trim()
							: obj.message,
					validationErrors: extracted,
				};
			}

			return {
				message: obj.message,
				validationErrors,
			};
		}
	}

	return encodeNormalBackendError(undefined);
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

			const logTag = `[${callbacksRef.current.label ?? "useEdenForm"}]`;

			try {
				const result = await callbacksRef.current.onSubmit(values);

				if (result.error === null) {
					await callbacksRef.current.onSuccess?.(result.data!);
					return;
				}

				const normalizedError = normalizeEdenErrorValue(result.error.value);
				const validationErrors = normalizedError.validationErrors;

				if (validationErrors.length > 0) {
					const formValues = form.getValues();
					const seenPaths = new Set<string>();
					const unmatchedErrors: FieldError[] = [];
					let focusedFirst = false;

					for (const error of validationErrors) {
						const normalizedPath = normalizeFieldPath(error.name);
						if (seenPaths.has(normalizedPath)) continue;
						seenPaths.add(normalizedPath);

						if (normalizedPath === "root" || normalizedPath.startsWith("root.")) {
							unmatchedErrors.push(error);
							continue;
						}

						const fieldExists = hasFormField(formValues, normalizedPath);

						form.setError(
							normalizedPath as Path<TFieldValues>,
							{
								type: error.type ?? "server",
								message: error.message,
							},
							{ shouldFocus: !focusedFirst && fieldExists },
						);

						if (fieldExists) {
							focusedFirst = true;
						} else {
							unmatchedErrors.push(error);
						}
					}

					if (unmatchedErrors.length > 0) {
						const unmatchedMessage = unmatchedErrors
							.map((err) => err.message)
							.join(". ");

						setServerError({
							message: unmatchedMessage,
							validationErrors: unmatchedErrors,
						});
						form.setError("root.serverError", {
							type: "server",
							message: unmatchedMessage,
						});

						console.warn(
							`${logTag} Validation error path(s) did not match registered form values; surfaced in root.serverError:`,
							{
								unmatchedErrors,
								formKeys: Object.keys(formValues ?? {}),
							},
						);
					}

					console.error(`${logTag} Server validation error:`, {
						status: result.error.status,
						message: normalizedError.message,
						validationErrors,
						raw: result.error.value,
					});

					toast.error(normalizedError.message);
					await callbacksRef.current.onError?.(normalizedError);
					return;
				}

				// Non-validation server error (400 / 401 / 403 / 409 / 500)
				setServerError(normalizedError);
				form.setError("root.serverError", {
					type: "server",
					message: normalizedError.message,
				});

				console.error(`${logTag} Server error (${result.error.status}):`, {
					error: normalizedError,
					raw: result.error.value,
				});

				toast.error(normalizedError.message);
				await callbacksRef.current.onError?.(normalizedError);
			} catch (error) {
				const errMessage = error instanceof Error ? error.message : String(error);
				const fallback = encodeNormalBackendError(
					"An unexpected error occurred. Please try again.",
				);

				setServerError(fallback);
				form.setError("root.serverError", {
					type: "server",
					message: fallback.message,
				});

				console.error(`${logTag} Unexpected submission error: ${errMessage}`, error);
				toast.error(fallback.message);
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
