import { type Control, type FieldPath, type FieldValues, Controller } from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export interface NumberInputProps<TFieldValues extends FieldValues> {
	name: FieldPath<TFieldValues>;
	control: Control<TFieldValues>;
	label: string;
	placeholder?: string;
	description?: string;
}

function NumberInput<TFieldValues extends FieldValues>(props: NumberInputProps<TFieldValues>) {
	return (	
		<Controller
			name={props.name}
			control={props.control}
			render={({ field, fieldState }) => (
				<Field data-invalid={fieldState.invalid}>
					<FieldLabel htmlFor={field.name}>{props.label}</FieldLabel>
					<Input
						{...field}
						id={field.name}
						type="number"
						onChange={(e) => {
							const val = e.target.valueAsNumber;
							field.onChange(isNaN(val) ? undefined : val);
						}}
						aria-invalid={fieldState.invalid}
						placeholder={props.placeholder}
						autoComplete="off"
					/>
					{props.description && <FieldDescription>{props.description}</FieldDescription>}

					{fieldState.invalid && <FieldError errors={[fieldState.error]} />}
				</Field>
			)}
		/>
	);
}

export default NumberInput;
