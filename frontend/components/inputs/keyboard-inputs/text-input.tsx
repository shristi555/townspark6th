"use client";

import type { FieldPathByValue, FieldValues } from "react-hook-form";

import { BaseInput, type BaseInputProps } from "./base-input";

export type TextInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, string | null | undefined> = FieldPathByValue<
		TFieldValues,
		string | null | undefined
	>,
> = Omit<BaseInputProps<TFieldValues, TName>, "type" | "parseValue">;

function TextInput<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, string | null | undefined> = FieldPathByValue<
		TFieldValues,
		string | null | undefined
	>,
>(props: TextInputProps<TFieldValues, TName>) {
	return <BaseInput {...props} type="text" />;
}

export default TextInput;
