"use client";

import ClearIcon from "@icons/clear";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
	Controller,
	type Control,
	type FieldPath,
	type FieldValues,
	type FieldError as RHFFieldError,
} from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type NativeInputProps = Omit<
	React.ComponentPropsWithoutRef<"input">,
	"name" | "value" | "defaultValue" | "onChange" | "onBlur" | "ref"
>;

export interface BaseInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends NativeInputProps {
	name: TName;
	control: Control<TFieldValues>;
	label?: string;
	description?: string;
	/** Delay in ms before committing to RHF. Omit or <= 0 for immediate updates. */
	debounceTime?: number;
	/** Show an inline clear button when the input has a value. Defaults to false. */
	showClearIcon?: boolean;
	/** Optional right-side slot (used by PasswordInput to replace clear icon). */
	endAdornment?: React.ReactNode;
	/** Transforms raw input string into the value committed to RHF. */
	parseValue?: (raw: string) => string | number | undefined;
}

function toInputString(value: unknown): string {
	if (value === null || value === undefined) return "";
	if (typeof value === "string") return value;
	if (typeof value === "number") return Number.isNaN(value) ? "" : String(value);
	// oxlint-disable-next-line typescript/no-base-to-string
	return String(value);
}

/** Extracts every unique error message, supporting both default and criteriaMode: "all". */
function extractFieldErrors(error: RHFFieldError | undefined): Array<{ message: string }> {
	if (!error) return [];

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

	return Array.from(messages, (message) => ({ message }));
}

type PendingCommit = { active: false } | { active: true; value: string | number | undefined };

interface BaseInputInnerProps extends NativeInputProps {
	field: {
		name: string;
		value: unknown;
		onChange: (value: unknown) => void;
		onBlur: () => void;
		ref: (instance: HTMLInputElement | null) => void;
		disabled?: boolean;
	};
	error: RHFFieldError | undefined;
	invalid: boolean;
	label?: string;
	description?: string;
	debounceTime?: number;
	showClearIcon: boolean;
	endAdornment?: React.ReactNode;
	parseValue?: (raw: string) => string | number | undefined;
}

function BaseInputInner({
	field,
	error,
	invalid,
	label,
	description,
	debounceTime,
	showClearIcon,
	endAdornment,
	parseValue,
	id,
	className,
	disabled,
	readOnly,
	...inputProps
}: BaseInputInnerProps) {
	const generatedId = useId();
	const inputId = id ?? generatedId;
	const descriptionId = `${inputId}-desc`;
	const errorId = `${inputId}-error`;

	const inputRef = useRef<HTMLInputElement | null>(null);
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const pendingRef = useRef<PendingCommit>({ active: false });

	const [localValue, setLocalValue] = useState<string>(() => toInputString(field.value));
	const [syncedExternal, setSyncedExternal] = useState<unknown>(field.value);

	// Sync when RHF updates value externally (e.g. form.reset(), setValue())
	// without overwriting intermediate typing states like "12." in NumberInput.
	if (!Object.is(field.value, syncedExternal)) {
		setSyncedExternal(field.value);
		setLocalValue(toInputString(field.value));
	}

	const cancelDebounce = useCallback(() => {
		if (timerRef.current !== null) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
		pendingRef.current = { active: false };
	}, []);

	const commitNow = useCallback(
		(nextValue: string | number | undefined) => {
			cancelDebounce();
			setSyncedExternal(nextValue);
			field.onChange(nextValue);
		},
		[cancelDebounce, field],
	);

	const flushDebounce = useCallback(() => {
		if (!pendingRef.current.active) return;
		const { value } = pendingRef.current;
		commitNow(value);
	}, [commitNow]);

	// Cancel pending timer when external value changes or component unmounts.
	useEffect(() => {
		return cancelDebounce;
	}, [syncedExternal, cancelDebounce]);

	// Native form integration:
	// - Capture-phase "submit" flushes pending value BEFORE RHF handleSubmit reads state.
	// - Native "reset" kills any pending timer so stale values never resurrect.
	useEffect(() => {
		const form = inputRef.current?.form;
		if (!form) return;

		form.addEventListener("submit", flushDebounce, { capture: true });
		form.addEventListener("reset", cancelDebounce);

		return () => {
			form.removeEventListener("submit", flushDebounce, { capture: true });
			form.removeEventListener("reset", cancelDebounce);
		};
	}, [flushDebounce, cancelDebounce]);

	const mergedRef = useCallback(
		(node: HTMLInputElement | null) => {
			inputRef.current = node;
			field.ref(node);
		},
		[field],
	);

	const isDisabled = disabled ?? field.disabled ?? false;
	const hasDebounce = typeof debounceTime === "number" && debounceTime > 0;

	const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const raw = event.target.value;
		setLocalValue(raw);

		const parsed = parseValue ? parseValue(raw) : raw;

		if (!hasDebounce) {
			commitNow(parsed);
			return;
		}

		pendingRef.current = { active: true, value: parsed };
		if (timerRef.current !== null) {
			clearTimeout(timerRef.current);
		}
		timerRef.current = setTimeout(flushDebounce, debounceTime);
	};

	const handleBlur = () => {
		flushDebounce();
		field.onBlur();
	};

	const handleClear = () => {
		setLocalValue("");
		commitNow(parseValue ? parseValue("") : "");
		inputRef.current?.focus();
	};

	const errors = extractFieldErrors(error);
	const showClear =
		showClearIcon && !endAdornment && !isDisabled && !readOnly && localValue.length > 0;
	const hasRightSlot = Boolean(endAdornment) || showClear;

	const describedBy = [description ? descriptionId : null, errors.length > 0 ? errorId : null]
		.filter((part): part is string => part !== null)
		.join(" ");

	return (
		<Field data-invalid={invalid}>
			{label && <FieldLabel htmlFor={inputId}>{label}</FieldLabel>}

			<div className="relative flex items-center">
				<Input
					{...inputProps}
					id={inputId}
					ref={mergedRef}
					name={field.name}
					value={localValue}
					disabled={isDisabled}
					readOnly={readOnly}
					aria-invalid={invalid}
					aria-describedby={describedBy || undefined}
					onChange={handleChange}
					onBlur={handleBlur}
					className={
						hasRightSlot ? (className ? `${className} pr-9` : "pr-9") : className
					}
				/>

				{endAdornment ? (
					<div className="absolute right-2 flex items-center">{endAdornment}</div>
				) : showClear ? (
					<button
						type="button"
						onClick={handleClear}
						aria-label={label ? `Clear ${label}` : "Clear input"}
						className="text-muted-foreground hover:text-foreground absolute right-2 inline-flex size-6 items-center justify-center rounded-sm transition-colors focus-visible:ring-2 focus-visible:outline-none">
						<ClearIcon />
					</button>
				) : null}
			</div>

			{description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}

			{errors.length > 0 && <FieldError id={errorId} errors={errors} />}
		</Field>
	);
}

export function BaseInput<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({ name, control, showClearIcon = false, ...rest }: BaseInputProps<TFieldValues, TName>) {
	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => (
				<BaseInputInner
					{...rest}
					field={field}
					error={fieldState.error}
					invalid={fieldState.invalid}
					showClearIcon={showClearIcon}
				/>
			)}
		/>
	);
}
