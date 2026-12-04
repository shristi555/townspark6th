import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type Control, type FieldPath, type FieldValues, Controller } from "react-hook-form";

export interface TextInputProps<TFieldValues extends FieldValues> {
	// 2. FieldPath enforces that `name` must be a valid path inside the form schema
	name: FieldPath<TFieldValues>;
	// 3. Control ties the component to the exact shape of your form
	control: Control<TFieldValues>;
	label: string;
	placeholder?: string;
	description?: string;
	type?: React.HTMLInputTypeAttribute;
}

function TextInput<TFieldValues extends FieldValues>(props: TextInputProps<TFieldValues>) {
	return (
		<Controller
			name={props.name}
			control={props.control}
			render={({ field, fieldState }) => (
				<Field data-invalid={fieldState.invalid}>
					<FieldLabel htmlFor={field.name}>{props.label}</FieldLabel>
					<Input
						{...field}
						type={props.type}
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

export default TextInput;
