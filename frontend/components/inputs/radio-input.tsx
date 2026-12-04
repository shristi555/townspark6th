"use client";

import {
    Field,
    FieldContent,
    FieldDescription,
    FieldError,
    FieldLabel,
    FieldLegend,
    FieldSet,
    FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
    type Control,
    type FieldPath,
    type FieldPathValue,
    type FieldValues,
    Controller,
} from "react-hook-form";

export interface RadioInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	description?: string;
	options: {
		// Enforces that the ID strictly matches the allowed literal union of the field
		id: Extract<NonNullable<FieldPathValue<TFieldValues, TName>>, string>;
		title: string;
		description?: string;
	}[];
}

function RadioInput<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>({
	name,
	control,
	label,
	description,
	options,
}: RadioInputProps<TFieldValues, TName>) {
	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => (
				<FieldSet>
					<FieldLegend>{label}</FieldLegend>
					{description && <FieldDescription>{description}</FieldDescription>}

					<RadioGroup
						name={field.name}
						value={field.value as string}
						onValueChange={field.onChange}>
						{options.map((option) => (
							<FieldLabel
								key={option.id}
								htmlFor={`form-rhf-radiogroup-${name}-${option.id}`}>
								<Field orientation="horizontal" data-invalid={fieldState.invalid}>
									<FieldContent>
										<FieldTitle>{option.title}</FieldTitle>
										{option.description && (
											<FieldDescription>
												{option.description}
											</FieldDescription>
										)}
									</FieldContent>
									<RadioGroupItem
										value={option.id}
										id={`form-rhf-radiogroup-${name}-${option.id}`}
										aria-invalid={fieldState.invalid}
									/>
								</Field>
							</FieldLabel>
						))}
					</RadioGroup>
					{fieldState.invalid && fieldState.error && (
						<FieldError errors={[fieldState.error]} />
					)}
				</FieldSet>
			)}
		/>
	);
}

export default RadioInput;
