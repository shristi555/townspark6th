import type { EdenResponseFormat } from "@api/client";
import { useState, useTransition } from "react";
import { toast } from "sonner";

interface UseEdenActionProps<TArgs extends unknown[], TData> {
	/**
	 * The API call to your service layer.
	 * The arguments you define here will be strictly required when calling `execute`.
	 */
	action: (...args: TArgs) => Promise<EdenResponseFormat<TData>>;

	/**
	 * Triggered only if the server returns no error.
	 */
	onSuccess?: (data: TData) => void | Promise<void>;

	/**
	 * Triggered if the server returns a handled error.
	 * The toast is automatically shown, so you only need this for additional cleanup.
	 */
	onError?: (error: BackendErrorFormat) => void | Promise<void>;

	/**
	 * Optional label for logging and debugging purposes.
	 */
	label?: string;
}

export function useEdenAction<TArgs extends unknown[], TData>({
	action,
	onSuccess,
	onError,
	label = "Unnamed Action",
}: UseEdenActionProps<TArgs, TData>) {
	const [isPending, startTransition] = useTransition();
	const [error, setError] = useState<string | null>(null);

	const handleServerError = async (errorResponse: BackendErrorFormat) => {
		setError(errorResponse.message);
		toast.error(errorResponse.message);

		// Await the hook callback so it finishes during the transition
		await onError?.(errorResponse);
	};

	const handleFatalError = (err: unknown) => {
		console.error(`[${label}] Unexpected execution error:`, err);
		const errorMsg =
			err instanceof Error
				? err.message
				: typeof err === "string"
					? err
					: "An unexpected error occurred. Please try again.";
		const fallbackMessage = `Action error: ${errorMsg}`;

		setError(fallbackMessage);
		toast.error(fallbackMessage);
	};

	const execute = (...args: TArgs) => {
		setError(null);

		// Return the async function execution inside startTransition
		startTransition(async () => {
			try {
				const result = await action(...args);

				if (result.error) {
					console.log(
						`Error occurred \n Status: ${result.error.status} \n Error details: ${JSON.stringify(result.error)}`,
					);
					await handleServerError(result.error.value);
					return;
				}

				if (!result.data) {
					handleFatalError("Error was null but No data returned from the action.");
					return;
				}

				// Safely await the success state updates inside the transition
				await onSuccess?.(result.data);
			} catch (err) {
				handleFatalError(err);
			}
		});
	};

	return {
		isPending,
		execute,
		error,
	};
}
