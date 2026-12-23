"use client";

import EyeClosed from "@icons/eye-closed";
import EyeOpen from "@icons/eye-open";
import { useState } from "react";
import type { FieldPathByValue, FieldValues } from "react-hook-form";

import { RHFInput, type RHFInputProps } from "./rhf-input";

export type PasswordInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, string | null | undefined> = FieldPathByValue<
		TFieldValues,
		string | null | undefined
	>,
> = Omit<
	RHFInputProps<TFieldValues, TName>,
	"type" | "parseValue" | "showClearIcon" | "endAdornment"
>;

function preventFocusLoss(event: React.MouseEvent<HTMLButtonElement>) {
	event.preventDefault();
}

function PasswordInput<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, string | null | undefined> = FieldPathByValue<
		TFieldValues,
		string | null | undefined
	>,
>(props: PasswordInputProps<TFieldValues, TName>) {
	const [visible, setVisible] = useState(false);

	return (
		<RHFInput
			autoComplete="current-password"
			{...props}
			type={visible ? "text" : "password"}
			showClearIcon={false}
			endAdornment={
				<button
					type="button"
					disabled={props.disabled}
					onMouseDown={preventFocusLoss}
					onClick={() => setVisible((prev) => !prev)}
					aria-label={visible ? "Hide password" : "Show password"}
					aria-pressed={visible}
					className="text-muted-foreground hover:text-foreground inline-flex size-6 items-center justify-center rounded-sm transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50">
					{visible ? <EyeOpen /> : <EyeClosed />}
				</button>
			}
		/>
	);
}

export default PasswordInput;
