"use client";

import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
} from "@/components/ui/field";
import { type Control, type FieldPath, type FieldValues, Controller } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";

export interface CheckboxInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	description?: string;
	tasks: {
		id: string;
		label: string;
	}[];
}

function CheckboxInput<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>({
	name,
	control,
	label,
	description,
	tasks,
}: CheckboxInputProps<TFieldValues, TName>) {
	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => {
				// Ensure value is always an array to prevent .includes() crashes
				const values = (field.value || []) as string[];

				return (
					<FieldSet>
						<FieldLegend variant="label">{label}</FieldLegend>
						{description && <FieldDescription>{description}</FieldDescription>}

						<FieldGroup data-slot="checkbox-group">
							{tasks.map((task) => (
								<Field
									key={task.id}
									orientation="horizontal"
									data-invalid={fieldState.invalid}>
									<Checkbox
										id={`form-rhf-checkbox-${name}-${task.id}`}
										name={field.name}
										aria-invalid={fieldState.invalid}
										checked={values.includes(task.id)}
										onCheckedChange={(checked) => {
											const newValue = checked
												? [...values, task.id]
												: values.filter((val) => val !== task.id);
											field.onChange(newValue);
										}}
									/>
									<FieldLabel
										htmlFor={`form-rhf-checkbox-${name}-${task.id}`}
										className="font-normal">
										{task.label}
									</FieldLabel>
								</Field>
							))}
						</FieldGroup>
						{fieldState.invalid && fieldState.error && (
							<FieldError errors={[fieldState.error]} />
						)}
					</FieldSet>
				);
			}}
		/>
	);
}

export default CheckboxInput;
