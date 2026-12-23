"use client";

import CloudUploadIcon from "@icons/cloud-upload";
import * as React from "react";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";

export function DropzonePrompt({ multiple = false }: { multiple?: boolean }) {
	return (
		<div className="flex flex-col items-center justify-center pt-3 pb-4 w-full select-none">
			<CloudUploadIcon className="text-primary w-8 h-8 mb-3" />
			<p className="mb-1 text-sm text-primary">
				<span className="font-semibold">Click to upload</span> or drag and drop
			</p>
			<p className="text-xs text-primary">
				{multiple
					? "JPG, PNG, WEBP, GIF, AVIF or HEIC (multiple)"
					: "JPG, PNG, WEBP, GIF, AVIF or HEIC"}
			</p>
		</div>
	);
}

export interface ImageFieldShellProps {
	htmlFor: string;
	label: string;
	description?: string;
	invalid?: boolean;
	children: React.ReactNode;
}

export function ImageFieldShell({
	htmlFor,
	label,
	description,
	invalid,
	children,
}: ImageFieldShellProps) {
	return (
		<Field data-invalid={invalid}>
			<FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
			{children}
			{description && <FieldDescription>{description}</FieldDescription>}
		</Field>
	);
}
