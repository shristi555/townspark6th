"use client";

import ClearIcon from "@icons/clear";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type NativeInputProps = Omit<
	React.ComponentPropsWithoutRef<"input">,
	"value" | "defaultValue" | "onChange" | "ref"
>;

export interface FieldErrorItem {
	message: string;
}

export type BaseInputError = string | ReadonlyArray<FieldErrorItem>;

export interface BaseInputCommonProps extends NativeInputProps {
	ref?: React.Ref<HTMLInputElement>;
	value?: unknown;
	defaultValue?: unknown;
	label?: string;
	description?: string;
	/** Accepts a single error string (standalone) or an error list (e.g. from RHF). */
	error?: BaseInputError;
	/** Overrides invalid state. Defaults to true whenever `error` is non-empty. */
	invalid?: boolean;
	/** Delay in ms before firing `onValueChange`. Omit or <= 0 for immediate updates. */
	debounceTime?: number;
	/** Show an inline clear button when the input has a value. Defaults to false. */
	showClearIcon?: boolean;
	/** Leading icon inside the input (e.g. search icon). */
	startIcon?: React.ReactNode;
	/** Optional right-side slot (e.g. password toggle, replaces clear icon). */
	endAdornment?: React.ReactNode;
}

type BaseInputValueProps<TValue> =
	| {
			onValueChange?: (value: string) => void;
			parseValue?: undefined;
	  }
	| {
			onValueChange?: (value: TValue) => void;
			parseValue: (raw: string) => TValue;
	  };

export type BaseInputProps<TValue = string> = BaseInputCommonProps & BaseInputValueProps<TValue>;

interface DebounceState {
	timer: ReturnType<typeof setTimeout> | null;
	pendingRaw: string | null;
}

const EMPTY_ERRORS: FieldErrorItem[] = [];

function toInputString(value: unknown): string {
	if (value === null || value === undefined) return "";
	if (typeof value === "string") return value;
	if (typeof value === "number") return Number.isNaN(value) ? "" : String(value);
	// oxlint-disable-next-line typescript/no-base-to-string
	return String(value);
}

function normalizeErrors(error: BaseInputError | undefined): FieldErrorItem[] {
	if (!error) return EMPTY_ERRORS;
	if (typeof error === "string") return error.length > 0 ? [{ message: error }] : EMPTY_ERRORS;
	return error.length === 0 ? EMPTY_ERRORS : [...error];
}

export function BaseInput<TValue = string>(props: BaseInputProps<TValue>) {
	const {
		ref,
		value,
		defaultValue,
		label,
		description,
		error,
		invalid,
		debounceTime,
		showClearIcon = false,
		startIcon,
		endAdornment,
		id,
		className,
		disabled = false,
		readOnly,
		onBlur,
		// Extracted so they are not spread onto the native <input>
		onValueChange: _onValueChange,
		parseValue: _parseValue,
		...inputProps
	} = props;

	const generatedId = useId();
	const inputId = id ?? generatedId;
	const descriptionId = `${inputId}-desc`;
	const errorId = `${inputId}-error`;

	const isControlled = value !== undefined;
	const delay = typeof debounceTime === "number" && debounceTime > 0 ? debounceTime : 0;

	const inputRef = useRef<HTMLInputElement | null>(null);
	const debounceRef = useRef<DebounceState | null>(null);

	const [localValue, setLocalValue] = useState<string>(() =>
		toInputString(isControlled ? value : defaultValue),
	);
	const [syncedExternal, setSyncedExternal] = useState<unknown>(value);

	// Sync when controlled value changes externally (e.g. form.reset(), setValue())
	// without clobbering intermediate typing states like "12." in a numeric input.
	if (isControlled && !Object.is(value, syncedExternal)) {
		setSyncedExternal(value);
		setLocalValue(toInputString(value));
	}

	const commitRaw = (raw: string) => {
		if (props.parseValue) {
			const parsed = props.parseValue(raw);
			if (isControlled) setSyncedExternal(parsed);
			props.onValueChange?.(parsed);
		} else {
			if (isControlled) setSyncedExternal(raw);
			props.onValueChange?.(raw);
		}
	};

	const commitRef = useRef(commitRaw);
	useEffect(() => {
		commitRef.current = commitRaw;
	});

	const cancelDebounce = useCallback(() => {
		const state = debounceRef.current;
		if (!state) return;
		if (state.timer !== null) {
			clearTimeout(state.timer);
			state.timer = null;
		}
		state.pendingRaw = null;
	}, []);

	const flushDebounce = useCallback(() => {
		const state = debounceRef.current;
		if (!state || state.pendingRaw === null) return;
		const raw = state.pendingRaw;
		cancelDebounce();
		commitRef.current(raw);
	}, [cancelDebounce]);

	// Cancel pending timer when external value changes or on unmount.
	useEffect(() => cancelDebounce, [syncedExternal, cancelDebounce]);

	// Only register native form listeners when debouncing is active.
	useEffect(() => {
		if (delay === 0) return;
		const form = inputRef.current?.form;
		if (!form) return;

		form.addEventListener("submit", flushDebounce, { capture: true });
		form.addEventListener("reset", cancelDebounce);

		return () => {
			form.removeEventListener("submit", flushDebounce, { capture: true });
			form.removeEventListener("reset", cancelDebounce);
		};
	}, [delay, flushDebounce, cancelDebounce]);

	const mergedRef = useCallback(
		(node: HTMLInputElement | null) => {
			inputRef.current = node;
			if (typeof ref === "function") {
				ref(node);
			} else if (ref) {
				ref.current = node;
			}
		},
		[ref],
	);

	const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const raw = event.target.value;
		setLocalValue(raw);

		if (delay === 0) {
			commitRaw(raw);
			return;
		}

		const state =
			debounceRef.current ?? (debounceRef.current = { timer: null, pendingRaw: null });
		state.pendingRaw = raw;
		if (state.timer !== null) {
			clearTimeout(state.timer);
		}
		state.timer = setTimeout(flushDebounce, delay);
	};

	const handleBlur: React.FocusEventHandler<HTMLInputElement> = (event) => {
		flushDebounce();
		onBlur?.(event);
	};

	const handleClear = () => {
		cancelDebounce();
		setLocalValue("");
		commitRaw("");
		inputRef.current?.focus();
	};

	const errors = normalizeErrors(error);
	const isInvalid = invalid ?? errors.length > 0;
	const showClear =
		showClearIcon && !endAdornment && !disabled && !readOnly && localValue.length > 0;
	const hasRightSlot = Boolean(endAdornment) || showClear;

	let describedBy = description ? descriptionId : "";
	if (errors.length > 0) {
		describedBy = describedBy ? `${describedBy} ${errorId}` : errorId;
	}

	let inputClassName = className ?? "";
	if (startIcon) inputClassName = inputClassName ? `${inputClassName} pl-9` : "pl-9";
	if (hasRightSlot) inputClassName = inputClassName ? `${inputClassName} pr-9` : "pr-9";

	return (
		<Field data-invalid={isInvalid}>
			{label && <FieldLabel htmlFor={inputId}>{label}</FieldLabel>}

			<div className="relative flex items-center">
				{startIcon && (
					<span
						aria-hidden="true"
						className="text-muted-foreground pointer-events-none absolute left-3 flex items-center [&>svg]:size-4">
						{startIcon}
					</span>
				)}

				<Input
					{...inputProps}
					id={inputId}
					ref={mergedRef}
					value={localValue}
					disabled={disabled}
					readOnly={readOnly}
					aria-invalid={isInvalid}
					aria-describedby={describedBy || undefined}
					onChange={handleChange}
					onBlur={handleBlur}
					className={inputClassName || undefined}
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
