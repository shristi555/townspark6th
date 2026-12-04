import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { type Control, type FieldPath, type FieldValues, Controller } from "react-hook-form";

import { MarkdownEditor } from "@/components/editor/markdown-editor";

export interface MarkdownInputProps<TFieldValues extends FieldValues> {
	name: FieldPath<TFieldValues>;
	control: Control<TFieldValues>;

	label: string;
	placeholder?: string;
	description?: string;
}

function MarkdownInput<TFieldValues extends FieldValues>(props: MarkdownInputProps<TFieldValues>) {
	return (
		<Controller
			name={props.name}
			control={props.control}
			render={({ field, fieldState }) => (
				<Field data-invalid={fieldState.invalid}>
					<FieldLabel htmlFor={field.name}>{props.label}</FieldLabel>
					<div
						id={field.name}
						className={
							fieldState.invalid ? "border-destructive rounded-md border" : ""
						}>
						<MarkdownEditor
							value={field.value || ""}
							onChange={field.onChange}
							placeholder={props.placeholder}
						/>
					</div>
					{props.description && <FieldDescription>{props.description}</FieldDescription>}

					{fieldState.invalid && <FieldError errors={[fieldState.error]} />}
				</Field>
			)}
		/>
	);
}

export default MarkdownInput;
