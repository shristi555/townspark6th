// oxlint-disable promise/prefer-await-to-then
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

const MAX_FILE_SIZE_MB = Number(process.env.NEXT_RAW_MAX_FILE_SIZE_MB) || 10;

export function ImageInput<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>(
	props: ImageInputProps<TFieldValues, TName>,
) {
	return (
		<BaseImageInput
			{...props}
			multiple={false}
			maxFiles={1}
			maxSizeMB={MAX_FILE_SIZE_MB}
			skipImageCompression
		/>
	);
}

export default ImageInput;
