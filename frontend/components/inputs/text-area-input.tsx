import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupText,
    InputGroupTextarea,
} from "@/components/ui/input-group";
import { type Control, type FieldPath, type FieldValues, Controller } from "react-hook-form";

export interface TextInputProps<TFieldValues extends FieldValues> {
	// 2. FieldPath enforces that `name` must be a valid path inside the form schema
	name: FieldPath<TFieldValues>;
	// 3. Control ties the component to the exact shape of your form
	control: Control<TFieldValues>;
	label: string;
	maxLength?: number;
	placeholder?: string;
	description?: string;
}

function TextAreaInput<TFieldValues extends FieldValues>(props: TextInputProps<TFieldValues>) {
	return (
		<Controller
			name={props.name}
			control={props.control}
			render={({ field, fieldState }) => (
				<Field data-invalid={fieldState.invalid}>
					<FieldLabel htmlFor={props.name}>{props.label}</FieldLabel>
					<InputGroup>
						<InputGroupTextarea
							{...field}
							id={`${props.name}-id-for-rhf`}
							placeholder={props.placeholder}
							rows={6}
							className="min-h-24 resize-none"
							maxLength={props.maxLength}
							aria-invalid={fieldState.invalid}
						/>
						<InputGroupAddon align="block-end">
							<InputGroupText className="tabular-nums">
								{field.value.length}/{props.maxLength}
							</InputGroupText>
						</InputGroupAddon>
					</InputGroup>
					{props.description && <FieldDescription>{props.description}</FieldDescription>}
					{fieldState.invalid && <FieldError errors={[fieldState.error]} />}
				</Field>
			)}
		/>
	);
}

export default TextAreaInput;
