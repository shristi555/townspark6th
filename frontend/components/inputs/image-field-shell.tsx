"use client";

import * as React from "react";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";

const CLOUD_ICON = (
	<svg
		className="w-8 h-8 mb-3 text-primary"
		aria-hidden="true"
		xmlns="http://www.w3.org/2000/svg"
		fill="none"
		viewBox="0 0 20 16">
		<path
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth="2"
			d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
		/>
	</svg>
);

export function DropzonePrompt({ multiple = false }: { multiple?: boolean }) {
	return (
		<div className="flex flex-col items-center justify-center pt-3 pb-4 w-full select-none">
			{CLOUD_ICON}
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
