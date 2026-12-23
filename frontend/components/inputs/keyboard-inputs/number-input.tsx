"use client";

import type { FieldPathByValue, FieldValues } from "react-hook-form";

import { RHFInput, type RHFInputProps } from "./rhf-input";

function parseNumberInput(raw: string): number | undefined {
	if (raw.trim() === "") return undefined;
	const parsed = Number(raw);
	return Number.isNaN(parsed) ? undefined : parsed;
}

export type NumberInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, number | null | undefined> = FieldPathByValue<
		TFieldValues,
		number | null | undefined
	>,
> = Omit<RHFInputProps<TFieldValues, TName>, "type" | "parseValue">;

function NumberInput<
	TFieldValues extends FieldValues,
	TName extends FieldPathByValue<TFieldValues, number | null | undefined> = FieldPathByValue<
		TFieldValues,
		number | null | undefined
	>,
>(props: NumberInputProps<TFieldValues, TName>) {
	return <RHFInput inputMode="decimal" {...props} type="number" parseValue={parseNumberInput} />;
}

export default NumberInput;
