"use client";

import { type Control, type FieldPath, type FieldValues } from "react-hook-form";

import { BaseImageInput } from "./base-image-input";

export interface ImageInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	description?: string;
	initialData?: string | null;
}

export function ImageInput<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>(
	props: ImageInputProps<TFieldValues, TName>,
) {
	return <BaseImageInput {...props} multiple={false} maxFiles={1} />;
}

export default ImageInput;
