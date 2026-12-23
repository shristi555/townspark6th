"use client";

import EyeClosed from "@icons/eye-closed";
import EyeOpen from "@icons/eye-open";
import { useState } from "react";
import type { FieldPathByValue, FieldValues } from "react-hook-form";

import { BaseInput, type BaseInputProps } from "./base-input";

export type PasswordInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, string | null | undefined> = FieldPathByValue<
		TFieldValues,
		string | null | undefined
	>,
> = Omit<
	BaseInputProps<TFieldValues, TName>,
	"type" | "parseValue" | "showClearIcon" | "endAdornment"
>;

function PasswordInput<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, string | null | undefined> = FieldPathByValue<
		TFieldValues,
		string | null | undefined
	>,
>(props: PasswordInputProps<TFieldValues, TName>) {
	const [visible, setVisible] = useState(false);

	return (
		<BaseInput
			autoComplete="current-password"
			{...props}
			type={visible ? "text" : "password"}
			showClearIcon={false}
			endAdornment={
				<button
					type="button"
					onClick={() => setVisible((prev) => !prev)}
					aria-label={visible ? "Hide password" : "Show password"}
					aria-pressed={visible}
					className="text-muted-foreground hover:text-foreground inline-flex size-6 items-center justify-center rounded-sm transition-colors focus-visible:ring-2 focus-visible:outline-none">
					{visible ? <EyeOpen /> : <EyeClosed />}
				</button>
			}
		/>
	);
}

export default PasswordInput;
