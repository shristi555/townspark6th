"use client";

/**
 * The native password input
 * has eye icon and toggle out of the box
 */
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { type Control, type FieldPath, type FieldValues, Controller } from "react-hook-form";

export interface PasswordInputProps<TFieldValues extends FieldValues> {
	name: FieldPath<TFieldValues>;
	control: Control<TFieldValues>;
	label: string;
	placeholder?: string;
	description?: string;
}

function PasswordInput<TFieldValues extends FieldValues>(props: PasswordInputProps<TFieldValues>) {
	const [showPassword, setShowPassword] = useState(false);
	return (
		<Controller
			name={props.name}
			control={props.control}
			render={({ field, fieldState }) => (
				<Field data-invalid={fieldState.invalid}>
					<FieldLabel htmlFor={field.name}>{props.label}</FieldLabel>
					<div className="relative">
						<Input
							// ...field automatically spreads onChange, onBlur, name, ref, and value
							{...field}
							//this is strictly just the text input if more is needed then make new input component dont clutter it
							type={showPassword ? "text" : "password"}
							placeholder={props.placeholder}
							autoComplete="new-password"
						/>
						<button
							type="button"
							className="absolute right-1 top-1/2 -translate-y-1/2 p-5"
							onClick={() => setShowPassword((prev) => !prev)}
							aria-label={showPassword ? "Hide password" : "Show password"}>
							<span className="relative flex size-4 items-center justify-center">
								<Eye
									className={`absolute size-4 transition-opacity duration-150 ${
										showPassword ? "opacity-0" : "opacity-100"
									}`}
								/>
								<EyeOff
									className={`absolute size-4 transition-opacity duration-150 ${
										showPassword ? "opacity-100" : "opacity-0"
									}`}
								/>
							</span>
						</button>
					</div>
					{props.description && <FieldDescription>{props.description}</FieldDescription>}

					{fieldState.invalid && <FieldError errors={[fieldState.error]} />}
				</Field>
			)}
		/>
	);
}

export default PasswordInput;
