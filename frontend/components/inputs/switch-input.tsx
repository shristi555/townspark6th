"use client";

import {
    Field,
    FieldContent,
    FieldDescription,
    FieldError,
    FieldLabel,
} from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { type Control, type FieldPath, type FieldValues, Controller } from "react-hook-form";

export interface SwitchInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	description?: string;
}

function SwitchInput<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>({
	name,
	control,
	label,
	description,
}: SwitchInputProps<TFieldValues, TName>) {
	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => (
				<Field orientation="horizontal" data-invalid={fieldState.invalid}>
					<FieldContent>
						<FieldLabel htmlFor={`form-rhf-switch-${name}`}>{label}</FieldLabel>
						{description && <FieldDescription>{description}</FieldDescription>}
						{fieldState.invalid && fieldState.error && (
							<FieldError errors={[fieldState.error]} />
						)}
					</FieldContent>
					<Switch
						id={`form-rhf-switch-${name}`}
						name={field.name}
						checked={!!field.value} // Cast to strict boolean
						onCheckedChange={field.onChange}
						aria-invalid={fieldState.invalid}
					/>
				</Field>
			)}
		/>
	);
}

export default SwitchInput;
