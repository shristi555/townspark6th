"use client";

import { useId } from "react";
import {
	Controller,
	type Control,
	type FieldError as RHFFieldError,
	type FieldPath,
	type FieldValues,
} from "react-hook-form";

import { LocationPicker } from "@/components/map/location-picker";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

import { extractFieldErrors } from "./primitives";

export const DEFAULT_LOCATION: LatLong = [27.6736, 85.3135];

export interface LocationInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label?: string;
	description?: string;
	fallbackLatLng?: LatLong;
	circleSize?: number;
	heading?: string;
	autoLocate?: boolean;
	className?: string;
}

function isLatLong(value: unknown): value is LatLong {
	return (
		Array.isArray(value) &&
		value.length === 2 &&
		typeof value[0] === "number" &&
		Number.isFinite(value[0]) &&
		typeof value[1] === "number" &&
		Number.isFinite(value[1])
	);
}

function coordsDiffer(a: LatLong, b: LatLong): boolean {
	return Math.abs(a[0] - b[0]) > 1e-6 || Math.abs(a[1] - b[1]) > 1e-6;
}

function extractLocationErrors(error: RHFFieldError | undefined): Array<{ message: string }> {
	if (!error) return [];

	const seen = new Set<string>();
	const result: Array<{ message: string }> = [];

	const push = (msg: string | undefined) => {
		if (msg && !seen.has(msg)) {
			seen.add(msg);
			result.push({ message: msg });
		}
	};

	for (const item of extractFieldErrors(error)) {
		push(item.message);
	}

	// Handle tuple element errors (e.g. location.0 / location.1)
	const record = error as Record<string, unknown>;
	for (const key of ["0", "1"]) {
		const nested = record[key] as RHFFieldError | undefined;
		if (nested && typeof nested === "object") {
			for (const item of extractFieldErrors(nested)) {
				push(item.message);
			}
		}
	}

	return result;
}

export function LocationInput<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
	name,
	control,
	label,
	description,
	fallbackLatLng = DEFAULT_LOCATION,
	circleSize,
	heading,
	autoLocate = false,
	className,
}: LocationInputProps<TFieldValues, TName>) {
	const fieldId = useId();
	const descriptionId = `${fieldId}-desc`;
	const errorId = `${fieldId}-error`;

	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => {
				const currentLatLng = isLatLong(field.value) ? field.value : fallbackLatLng;
				const errors = extractLocationErrors(fieldState.error);

				return (
					<Field data-invalid={fieldState.invalid} className={className}>
						{label && <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>}

						<LocationPicker
							initialLatLng={currentLatLng}
							value={currentLatLng}
							circleSize={circleSize}
							heading={heading}
							autoLocate={autoLocate}
							invalid={fieldState.invalid}
							onChange={({ latLng }) => {
								if (!isLatLong(field.value) || coordsDiffer(field.value, latLng)) {
									field.onChange(latLng);
								}
							}}
						/>

						{description && (
							<FieldDescription id={descriptionId}>{description}</FieldDescription>
						)}

						{errors.length > 0 && <FieldError id={errorId} errors={errors} />}
					</Field>
				);
			}}
		/>
	);
}

export default LocationInput;
