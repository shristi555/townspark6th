"use client";

import {
	Controller,
	type Control,
	type FieldPathByValue,
	type FieldPathValue,
	type FieldValues,
} from "react-hook-form";

import { extractFieldErrors } from "../primitives";
import { BaseSelect, type BaseSelectProps } from "./base-select";

type StringFieldPath<TFieldValues extends FieldValues> = FieldPathByValue<
	TFieldValues,
	string | null | undefined
>;

type AllowedSelectValue<
	TFieldValues extends FieldValues,
	TName extends StringFieldPath<TFieldValues>,
> = Extract<NonNullable<FieldPathValue<TFieldValues, TName>>, string>;

/**
 * Display Label -> Form Value map.
 * Values are strictly constrained to the exact string literal union of `TName`.
 */
export type SelectMapRecord<
	TFieldValues extends FieldValues,
	TName extends StringFieldPath<TFieldValues>,
> = Readonly<Record<string, AllowedSelectValue<TFieldValues, TName>>>;

export interface RHFSelectProps<
	TFieldValues extends FieldValues,
	TName extends StringFieldPath<TFieldValues>,
> extends Omit<
	BaseSelectProps<AllowedSelectValue<TFieldValues, TName>>,
	"name" | "ref" | "value" | "defaultValue" | "onValueChange" | "error" | "invalid"
> {
	name: TName;
	control: Control<TFieldValues>;
	selectMap: SelectMapRecord<TFieldValues, TName>;
}

/** Narrows an uninstantiated RHF field value to `TValue | ""` with zero type casting. */
function resolveSelectValue<TValue extends string>(
	selectMap: Readonly<Record<string, TValue>>,
	raw: unknown,
): TValue | "" {
	if (typeof raw !== "string" || raw.length === 0) return "";
	for (const label in selectMap) {
		if (!Object.hasOwn(selectMap, label)) continue;
		const val = selectMap[label];
		if (val !== undefined && val === raw) return val;
	}
	return "";
}

export function RHFSelect<
	TFieldValues extends FieldValues,
	TName extends StringFieldPath<TFieldValues>,
>({ name, control, selectMap, disabled, onBlur, ...rest }: RHFSelectProps<TFieldValues, TName>) {
	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => {
				const handleBlur: React.FocusEventHandler<HTMLButtonElement> = onBlur
					? (event) => {
							field.onBlur();
							onBlur(event);
						}
					: field.onBlur;

				return (
					<BaseSelect
						{...rest}
						ref={field.ref}
						name={field.name}
						selectMap={selectMap}
						value={resolveSelectValue(selectMap, field.value)}
						disabled={disabled ?? field.disabled}
						invalid={fieldState.invalid}
						error={extractFieldErrors(fieldState.error)}
						onBlur={handleBlur}
						onValueChange={field.onChange}
					/>
				);
			}}
		/>
	);
}

export default RHFSelect;
