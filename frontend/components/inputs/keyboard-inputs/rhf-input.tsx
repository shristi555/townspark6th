"use client";

import {
	Controller,
	type Control,
	type FieldPath,
	type FieldValues,
	type FieldError as RHFFieldError,
} from "react-hook-form";

import { BaseInput, type BaseInputCommonProps, type FieldErrorItem } from "./base-input";

export type RHFInputParsedValue = string | number | null | undefined;

export interface RHFInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends Omit<
	BaseInputCommonProps,
	"name" | "value" | "defaultValue" | "error" | "invalid" | "ref"
> {
	name: TName;
	control: Control<TFieldValues>;
	/** Transforms raw input string into the value committed to RHF. */
	parseValue?: (raw: string) => RHFInputParsedValue;
}

const EMPTY_ERRORS: FieldErrorItem[] = [];

/** Extracts every unique error message, supporting both default and criteriaMode: "all". */
function extractFieldErrors(error: RHFFieldError | undefined): FieldErrorItem[] {
	if (!error) return EMPTY_ERRORS;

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

	return messages.size === 0 ? EMPTY_ERRORS : Array.from(messages, (message) => ({ message }));
}

export function RHFInput<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({ name, control, disabled, onBlur, parseValue, ...rest }: RHFInputProps<TFieldValues, TName>) {
	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => {
				const handleBlur: React.FocusEventHandler<HTMLInputElement> = onBlur
					? (event) => {
							field.onBlur();
							onBlur(event);
						}
					: field.onBlur;

				const errors = extractFieldErrors(fieldState.error);
				const isDisabled = disabled ?? field.disabled;

				return parseValue ? (
					<BaseInput
						{...rest}
						ref={field.ref}
						name={field.name}
						value={field.value}
						disabled={isDisabled}
						invalid={fieldState.invalid}
						error={errors}
						onBlur={handleBlur}
						onValueChange={field.onChange}
						parseValue={parseValue}
					/>
				) : (
					<BaseInput
						{...rest}
						ref={field.ref}
						name={field.name}
						value={field.value}
						disabled={isDisabled}
						invalid={fieldState.invalid}
						error={errors}
						onBlur={handleBlur}
						onValueChange={field.onChange}
					/>
				);
			}}
		/>
	);
}
