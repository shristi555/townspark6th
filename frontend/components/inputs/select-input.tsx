"use client";

import { useDeferredValue, useId, useMemo, useRef, useState } from "react";
import {
	Controller,
	type Control,
	type FieldPathByValue,
	type FieldPathValue,
	type FieldValues,
} from "react-hook-form";

import {
	Field,
	FieldContent,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import { ClearButton, extractFieldErrors } from "./primitives";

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

export interface SelectInputProps<
	TFieldValues extends FieldValues,
	TName extends StringFieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	selectMap: SelectMapRecord<TFieldValues, TName>;
	placeholder?: string;
	description?: string;
	disabled?: boolean;
	/** Show a search input inside the dropdown to filter options. Defaults to false. */
	showSearchBar?: boolean;
	searchPlaceholder?: string;
	emptyMessage?: string;
	className?: string;
}

interface NormalizedOption {
	label: string;
	value: string;
	searchKey: string;
}

function toSelectString(value: unknown): string {
	return typeof value === "string" ? value : "";
}

interface SearchableDropdownProps {
	options: readonly NormalizedOption[];
	showSearchBar: boolean;
	searchPlaceholder: string;
	emptyMessage: string;
	query: string;
	onQueryChange: (next: string) => void;
}

/**
 * Isolated so typing in the search bar only re-renders the popup list,
 * never the FieldLabel, FieldDescription, FieldError, or parent form.
 */
function SearchableDropdown({
	options,
	showSearchBar,
	searchPlaceholder,
	emptyMessage,
	query,
	onQueryChange,
}: SearchableDropdownProps) {
	const searchInputRef = useRef<HTMLInputElement | null>(null);
	const deferredQuery = useDeferredValue(query);

	const filteredOptions = useMemo(() => {
		if (!showSearchBar) return options;
		const trimmed = deferredQuery.trim().toLowerCase();
		if (trimmed.length === 0) return options;
		return options.filter((opt) => opt.searchKey.includes(trimmed));
	}, [options, showSearchBar, deferredQuery]);

	const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
		// Prevent Base UI's built-in Select typeahead from stealing letters/Space
		// while still allowing Escape to close the dropdown.
		if (event.key !== "Escape") {
			event.stopPropagation();
		}
	};

	const handleClearSearch = () => {
		onQueryChange("");
		searchInputRef.current?.focus();
	};

	return (
		<SelectContent>
			{showSearchBar && (
				<div
					className="bg-popover sticky top-0 z-10 border-b p-1.5"
					onPointerDown={(e) => e.stopPropagation()}>
					<div className="relative flex items-center">
						<Input
							ref={searchInputRef}
							type="search"
							value={query}
							onChange={(e) => onQueryChange(e.target.value)}
							onKeyDown={handleKeyDown}
							placeholder={searchPlaceholder}
							aria-label={searchPlaceholder}
							autoComplete="off"
							className="h-8 pr-8 text-sm [&::-webkit-search-cancel-button]:hidden"
						/>
						{query.length > 0 && (
							<ClearButton onClick={handleClearSearch} label="Clear search" />
						)}
					</div>
				</div>
			)}

			{filteredOptions.length === 0 ? (
				<div role="status" className="text-muted-foreground py-4 text-center text-sm">
					{emptyMessage}
				</div>
			) : (
				filteredOptions.map((option) => (
					<SelectItem key={option.value} value={option.value}>
						{option.label}
					</SelectItem>
				))
			)}
		</SelectContent>
	);
}

export function SelectInput<
	TFieldValues extends FieldValues,
	TName extends StringFieldPath<TFieldValues>,
>({
	name,
	control,
	label,
	selectMap,
	placeholder = "Select",
	description,
	disabled,
	showSearchBar = false,
	searchPlaceholder = "Search...",
	emptyMessage = "No matching options",
	className,
}: SelectInputProps<TFieldValues, TName>) {
	const triggerId = useId();
	const descriptionId = `${triggerId}-desc`;
	const errorId = `${triggerId}-error`;
	const [query, setQuery] = useState("");

	// Precompute normalized entries and O(1) label lookup once per `selectMap` reference.
	// Zero type casting: `Extract<..., string>` is already assignable to `string`.
	const { options, labelByValue } = useMemo(() => {
		const normalized: NormalizedOption[] = [];
		const labels = new Map<string, string>();

		for (const [displayLabel, rawValue] of Object.entries(selectMap)) {
			normalized.push({
				label: displayLabel,
				value: rawValue,
				searchKey: `${displayLabel} ${rawValue}`.toLowerCase(),
			});
			labels.set(rawValue, displayLabel);
		}

		return { options: normalized, labelByValue: labels };
	}, [selectMap]);

	const handleOpenChange = (open: boolean) => {
		if (!open && query.length > 0) {
			setQuery("");
		}
	};

	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => {
				const currentValue = toSelectString(field.value);
				const selectedLabel = labelByValue.get(currentValue);
				const errors = extractFieldErrors(fieldState.error);
				const isDisabled = disabled ?? field.disabled ?? false;

				const describedBy = [
					description ? descriptionId : null,
					errors.length > 0 ? errorId : null,
				]
					.filter((part): part is string => part !== null)
					.join(" ");

				return (
					<Field orientation="responsive" data-invalid={fieldState.invalid}>
						<FieldContent>
							<FieldLabel htmlFor={triggerId}>{label}</FieldLabel>
							{description && (
								<FieldDescription id={descriptionId}>
									{description}
								</FieldDescription>
							)}
							{errors.length > 0 && <FieldError id={errorId} errors={errors} />}
						</FieldContent>

						<Select
							name={field.name}
							value={currentValue}
							disabled={isDisabled}
							onOpenChange={handleOpenChange}
							onValueChange={(nextValue: string | null) => {
								if (nextValue !== null) {
									field.onChange(nextValue);
								}
							}}>
							<SelectTrigger
								id={triggerId}
								ref={field.ref}
								onBlur={field.onBlur}
								aria-invalid={fieldState.invalid}
								aria-describedby={describedBy || undefined}
								className={
									className ? `min-w-[120px] ${className}` : "min-w-[120px]"
								}>
								<SelectValue placeholder={placeholder}>
									{selectedLabel ?? placeholder}
								</SelectValue>
							</SelectTrigger>

							<SearchableDropdown
								options={options}
								showSearchBar={showSearchBar}
								searchPlaceholder={searchPlaceholder}
								emptyMessage={emptyMessage}
								query={query}
								onQueryChange={setQuery}
							/>
						</Select>
					</Field>
				);
			}}
		/>
	);
}

export default SelectInput;
