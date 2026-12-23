"use client";

import ClearIcon from "@icons/clear";
import type { FieldError as RHFFieldError } from "react-hook-form";

/** Extracts every unique error message, supporting both default and criteriaMode: "all". */
export function extractFieldErrors(error: RHFFieldError | undefined): Array<{ message: string }> {
	if (!error) return [];

	const messages = new Set<string>();

	if (error.types) {
		for (const entry of Object.values(error.types)) {
			if (typeof entry === "string" && entry.length > 0) {
				messages.add(entry);
			} else if (Array.isArray(entry)) {
				for (const item of entry) {
					if (typeof item === "string" && item.length > 0) {
						messages.add(item);
					}
				}
			}
		}
	}

	if (messages.size === 0 && error.message) {
		messages.add(error.message);
	}

	return Array.from(messages, (message) => ({ message }));
}

interface ClearButtonProps {
	onClick: () => void;
	label: string;
}

export function ClearButton({ onClick, label }: ClearButtonProps) {
	return (
		<button
			type="button"
			onClick={onClick}
			aria-label={label}
			className="text-muted-foreground hover:text-foreground absolute right-2 inline-flex size-6 items-center justify-center rounded-sm transition-colors focus-visible:ring-2 focus-visible:outline-none">
			<ClearIcon className="size-4"></ClearIcon>
		</button>
	);
}
