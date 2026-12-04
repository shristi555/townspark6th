"use client";

import { type Control, type FieldPath, type FieldValues } from "react-hook-form";

import { BaseImageInput } from "./base-image-input";

// Module-level static fallback: evaluated once in memory
const DEFAULT_MAX_MULTIPLE_FILES = Number(process.env.NEXT_PUBLIC_MAX_MULTIPLE_IMAGES) || 10;

export interface MultipleImageInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	description?: string;
	maxFiles?: number;
	initialData?: string[] | null;
}

export function MultipleImageInput<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
>({
	maxFiles = DEFAULT_MAX_MULTIPLE_FILES,
	...props
}: MultipleImageInputProps<TFieldValues, TName>) {
	return <BaseImageInput {...props} multiple={true} maxFiles={maxFiles} />;
}

export default MultipleImageInput;
