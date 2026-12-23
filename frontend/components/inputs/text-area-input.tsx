"use client";

import { useId } from "react";
import { Controller, type Control, type FieldPathByValue, type FieldValues } from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupText,
	InputGroupTextarea,
} from "@/components/ui/input-group";

import { extractFieldErrors } from "./primitives";

type StringFieldPath<TFieldValues extends FieldValues> = FieldPathByValue<
	TFieldValues,
	string | null | undefined
>;

type NativeTextAreaProps = Omit<
	React.ComponentPropsWithoutRef<"textarea">,
	"name" | "value" | "defaultValue" | "onChange" | "onBlur" | "ref"
>;

export interface TextAreaInputProps<
	TFieldValues extends FieldValues,
	TName extends StringFieldPath<TFieldValues> = StringFieldPath<TFieldValues>,
> extends NativeTextAreaProps {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	description?: string;
}

function toTextAreaString(value: unknown): string {
	return typeof value === "string" ? value : "";
}

export function TextAreaInput<
	TFieldValues extends FieldValues,
	TName extends StringFieldPath<TFieldValues> = StringFieldPath<TFieldValues>,
>({
	name,
	control,
	label,
	description,
	id,
	rows = 6,
	maxLength,
	disabled,
	className,
	...textareaProps
}: TextAreaInputProps<TFieldValues, TName>) {
	const generatedId = useId();
	const textareaId = id ?? generatedId;
	const descriptionId = `${textareaId}-desc`;
	const errorId = `${textareaId}-error`;

	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => {
				const value = toTextAreaString(field.value);
				const errors = extractFieldErrors(fieldState.error);
				const isDisabled = disabled ?? field.disabled ?? false;

				const describedBy = [
					description ? descriptionId : null,
					errors.length > 0 ? errorId : null,
				]
					.filter((part): part is string => part !== null)
					.join(" ");

				return (
					<Field data-invalid={fieldState.invalid}>
						<FieldLabel htmlFor={textareaId}>{label}</FieldLabel>

						<InputGroup>
							<InputGroupTextarea
								{...textareaProps}
								id={textareaId}
								ref={field.ref}
								name={field.name}
								value={value}
								onChange={field.onChange}
								onBlur={field.onBlur}
								rows={rows}
								maxLength={maxLength}
								disabled={isDisabled}
								aria-invalid={fieldState.invalid}
								aria-describedby={describedBy || undefined}
								className={
									className
										? `min-h-24 resize-none ${className}`
										: "min-h-24 resize-none"
								}
							/>

							{maxLength !== undefined && (
								<InputGroupAddon align="block-end">
									<InputGroupText className="tabular-nums">
										{value.length}/{maxLength}
									</InputGroupText>
								</InputGroupAddon>
							)}
						</InputGroup>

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

export default TextAreaInput;
