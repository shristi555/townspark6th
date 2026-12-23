"use client";

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";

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

import { ClearButton } from "../primitives";

export interface FieldErrorItem {
	message: string;
}

export type BaseSelectError = string | ReadonlyArray<FieldErrorItem>;

export interface BaseSelectProps<TValue extends string = string> {
	ref?: React.Ref<HTMLButtonElement>;
	id?: string;
	name?: string;
	label: string;
	selectMap: Readonly<Record<string, TValue>>;
	/** Pass `""` or `null` for an empty controlled select; omit for uncontrolled. */
	value?: TValue | "" | null;
	defaultValue?: TValue;
	onValueChange?: (value: TValue) => void;
	onOpenChange?: (open: boolean) => void;
	onBlur?: React.FocusEventHandler<HTMLButtonElement>;
	placeholder?: string;
	description?: string;
	error?: BaseSelectError;
	invalid?: boolean;
	disabled?: boolean;
	/** Show a search input inside the dropdown to filter options. Defaults to false. */
	showSearchBar?: boolean;
	searchPlaceholder?: string;
	emptyMessage?: string;
	className?: string;
}

interface OptionEntry<TValue extends string> {
	label: string;
	value: TValue;
}

const EMPTY_ERRORS: FieldErrorItem[] = [];
const searchKeyCache = new WeakMap<object, readonly string[]>();

function getSearchKeys<TValue extends string>(
	selectMap: Readonly<Record<string, TValue>>,
	options: readonly OptionEntry<TValue>[],
): readonly string[] {
	const cached = searchKeyCache.get(selectMap);
	if (cached) return cached;

	const keys = options.map((opt) => `${opt.label} ${opt.value}`.toLowerCase());
	searchKeyCache.set(selectMap, keys);
	return keys;
}

function normalizeErrors(error: BaseSelectError | undefined): FieldErrorItem[] {
	if (!error) return EMPTY_ERRORS;
	if (typeof error === "string") return error.length > 0 ? [{ message: error }] : EMPTY_ERRORS;
	return error.length === 0 ? EMPTY_ERRORS : [...error];
}

function stopPointerPropagation(event: React.PointerEvent<HTMLDivElement>) {
	event.stopPropagation();
}

function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
	// Prevent Base UI's built-in Select typeahead from stealing letters/Space
	// while still allowing Escape to close the dropdown.
	if (event.key !== "Escape") {
		event.stopPropagation();
	}
}

interface SearchableSelectOptionsProps<TValue extends string> {
	selectMap: Readonly<Record<string, TValue>>;
	options: readonly OptionEntry<TValue>[];
	searchPlaceholder: string;
	emptyMessage: string;
	clearQueryRef: React.RefObject<(() => void) | null>;
}

/**
 * Mounted inside `<SelectContent>` only when `showSearchBar` is true and the popup is open.
 * Owns `query` locally so typing never re-renders the trigger, label, error, or parent form.
 */
function SearchableSelectOptions<TValue extends string>({
	selectMap,
	options,
	searchPlaceholder,
	emptyMessage,
	clearQueryRef,
}: SearchableSelectOptionsProps<TValue>) {
	const searchInputRef = useRef<HTMLInputElement | null>(null);
	const [query, setQuery] = useState("");
	const deferredQuery = useDeferredValue(query);

	useEffect(() => {
		clearQueryRef.current = () => setQuery("");
		return () => {
			clearQueryRef.current = null;
		};
	}, [clearQueryRef]);

	const filteredOptions = useMemo(() => {
		const trimmed = deferredQuery.trim().toLowerCase();
		if (trimmed.length === 0) return options;

		const keys = getSearchKeys(selectMap, options);
		const matches: OptionEntry<TValue>[] = [];
		for (let i = 0; i < options.length; i++) {
			const opt = options[i];
			const key = keys[i];
			if (opt !== undefined && key !== undefined && key.includes(trimmed)) {
				matches.push(opt);
			}
		}
		return matches;
	}, [selectMap, options, deferredQuery]);

	const handleClearSearch = () => {
		setQuery("");
		searchInputRef.current?.focus();
	};

	return (
		<>
			<div
				className="bg-popover sticky top-0 z-10 border-b p-1.5"
				onPointerDown={stopPointerPropagation}>
				<div className="relative flex items-center">
					<Input
						ref={searchInputRef}
						type="search"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						onKeyDown={handleSearchKeyDown}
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
		</>
	);
}

export function BaseSelect<TValue extends string = string>({
	ref,
	id,
	name,
	label,
	selectMap,
	value,
	defaultValue,
	onValueChange,
	onOpenChange,
	onBlur,
	placeholder = "Select",
	description,
	error,
	invalid,
	disabled = false,
	showSearchBar = false,
	searchPlaceholder = "Search...",
	emptyMessage = "No matching options",
	className,
}: BaseSelectProps<TValue>) {
	const generatedId = useId();
	const triggerId = id ?? generatedId;
	const descriptionId = `${triggerId}-desc`;
	const errorId = `${triggerId}-error`;

	const isControlled = value !== undefined;
	const [uncontrolledValue, setUncontrolledValue] = useState<string>(defaultValue ?? "");
	const clearQueryRef = useRef<(() => void) | null>(null);

	// Single pass without intermediate `Object.entries` tuple allocations.
	// `byValue` maps raw string -> `{ label, value: TValue }` for O(1) lookup & zero-cast narrowing.
	const { options, byValue } = useMemo(() => {
		const list: OptionEntry<TValue>[] = [];
		const map = new Map<string, OptionEntry<TValue>>();

		for (const displayLabel in selectMap) {
			if (!Object.hasOwn(selectMap, displayLabel)) continue;
			const rawValue = selectMap[displayLabel];
			if (rawValue === undefined) continue;
			const entry: OptionEntry<TValue> = { label: displayLabel, value: rawValue };
			list.push(entry);
			map.set(rawValue, entry);
		}

		return { options: list, byValue: map };
	}, [selectMap]);

	const currentValue = isControlled ? (value ?? "") : uncontrolledValue;
	const selectedLabel = byValue.get(currentValue)?.label;
	const errors = normalizeErrors(error);
	const isInvalid = invalid ?? errors.length > 0;

	let describedBy = description ? descriptionId : "";
	if (errors.length > 0) {
		describedBy = describedBy ? `${describedBy} ${errorId}` : errorId;
	}

	const handleValueChange = (nextValue: string | null) => {
		if (nextValue === null) return;
		const entry = byValue.get(nextValue);
		if (!entry) return;
		if (!isControlled) {
			setUncontrolledValue(entry.value);
		}
		onValueChange?.(entry.value);
	};

	const handleOpenChange = showSearchBar
		? (open: boolean) => {
				if (!open) clearQueryRef.current?.();
				onOpenChange?.(open);
			}
		: onOpenChange;

	return (
		<Field orientation="responsive" data-invalid={isInvalid}>
			<FieldContent>
				<FieldLabel htmlFor={triggerId}>{label}</FieldLabel>
				{description && (
					<FieldDescription id={descriptionId}>{description}</FieldDescription>
				)}
				{errors.length > 0 && <FieldError id={errorId} errors={errors} />}
			</FieldContent>

			<Select
				name={name}
				value={currentValue}
				disabled={disabled}
				onOpenChange={handleOpenChange}
				onValueChange={handleValueChange}>
				<SelectTrigger
					id={triggerId}
					ref={ref}
					onBlur={onBlur}
					aria-invalid={isInvalid}
					aria-describedby={describedBy || undefined}
					className={className ? `min-w-[120px] ${className}` : "min-w-[120px]"}>
					<SelectValue placeholder={placeholder}>
						{selectedLabel ?? placeholder}
					</SelectValue>
				</SelectTrigger>

				<SelectContent>
					{showSearchBar ? (
						<SearchableSelectOptions
							selectMap={selectMap}
							options={options}
							searchPlaceholder={searchPlaceholder}
							emptyMessage={emptyMessage}
							clearQueryRef={clearQueryRef}
						/>
					) : options.length === 0 ? (
						<div
							role="status"
							className="text-muted-foreground py-4 text-center text-sm">
							{emptyMessage}
						</div>
					) : (
						options.map((option) => (
							<SelectItem key={option.value} value={option.value}>
								{option.label}
							</SelectItem>
						))
					)}
				</SelectContent>
			</Select>
		</Field>
	);
}
