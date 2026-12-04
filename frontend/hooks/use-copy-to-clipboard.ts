import * as React from "react";

function oldSchoolCopy(text: string): void {
	const tempTextArea = document.createElement("textarea");

	tempTextArea.value = text;
	document.body.appendChild(tempTextArea);

	tempTextArea.select();
	document.execCommand("copy");

	document.body.removeChild(tempTextArea);
}

type CopyFn = (value: string) => Promise<void>;

/**
 * A React hook for copying text to the clipboard with
 * cross-browser support.
 *
 * This hook uses the modern Clipboard API
 * (`navigator.clipboard.writeText`) when available.
 * If the Clipboard API is not supported, it falls back
 * to the legacy `document.execCommand("copy")` method.
 *
 * @returns {[string | null, CopyFn]} A tuple containing:
 *
 * - `copiedValue` — The last successfully copied value.
 * - `copyToClipboard` — Function to copy a value to the clipboard.
 *
 * @example
 * ```tsx
 * const [copiedText, copyToClipboard] = useCopyToClipboard();
 *
 * <button onClick={() => copyToClipboard("Hello World")}>
 *   Copy
 * </button>
 * ```
 */
export function useCopyToClipboard(): [string | null, CopyFn] {
	const [state, setState] = React.useState<string | null>(null);

	const copyToClipboard = React.useCallback<CopyFn>(async (value) => {
		try {
			if (navigator?.clipboard?.writeText) {
				await navigator.clipboard.writeText(value);
			} else {
				throw new Error("Clipboard API not supported");
			}
		} catch {
			oldSchoolCopy(value);
		}

		setState(value);
	}, []);

	return [state, copyToClipboard];
}
