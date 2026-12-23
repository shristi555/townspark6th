"use client";

import type { FieldPathByValue, FieldValues } from "react-hook-form";

import { RHFInput, type RHFInputProps } from "./rhf-input";

export type TextInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, string | null | undefined> = FieldPathByValue<
		TFieldValues,
		string | null | undefined
	>,
> = Omit<RHFInputProps<TFieldValues, TName>, "type" | "parseValue">;

function TextInput<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, string | null | undefined> = FieldPathByValue<
		TFieldValues,
		string | null | undefined
	>,
>(props: TextInputProps<TFieldValues, TName>) {
	return <RHFInput {...props} type="text" />;
}

export default TextInput;
