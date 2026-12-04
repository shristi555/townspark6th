import { Controller } from "react-hook-form";

import {
	Field,
	FieldContent,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

/**
 * The select map is the mapping of the select display text and the actual value
 *
 * @example {
 * "English": "en",
 * "Nepali": "ne",
 * "Hindi": "hi"
 * }
 *
 * Pass it to the selectProps to generate the select options dynamically
 */
export type SelectMap = {
	[key: string]: string;
};

import {
	type Control,
	type FieldPath,
	type FieldPathValue,
	type FieldValues,
} from "react-hook-form";

export type SelectMapRecord<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> = Record<string, Extract<NonNullable<FieldPathValue<TFieldValues, TName>>, string>>;

export interface SelectInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	placeholder?: string;
	description?: string;
	/**
	 * A map of Display Label -> Form Value.
	 * TS enforces that the values here MUST match the exact union literals allowed by this specific field!
	 */
	selectMap: SelectMapRecord<TFieldValues, TName>;
}

function SelectInput<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>({
	name,
	control,
	label,
	placeholder,
	description,
	selectMap,
}: SelectInputProps<TFieldValues, TName>) {
	// Convert the strictly-typed map into an array for Shadcn
	const selectOptions = Object.entries(selectMap).map(([key, value]) => ({
		label: key,
		value: value as string, // Shadcn Select always expects a string
	}));

	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => (
				<Field orientation="responsive" data-invalid={fieldState.invalid}>
					<FieldContent>
						<FieldLabel htmlFor={`form-rhf-select-${name}`}>{label}</FieldLabel>
						{description && <FieldDescription>{description}</FieldDescription>}
						{fieldState.invalid && fieldState.error && (
							<FieldError errors={[fieldState.error]} />
						)}
					</FieldContent>

					<Select name={field.name} value={field.value} onValueChange={field.onChange}>
						<SelectTrigger
							id={`form-rhf-select-${name}`}
							aria-invalid={fieldState.invalid}
							className="min-w-[120px]">
							<SelectValue placeholder={placeholder || "Select"} />
						</SelectTrigger>
						<SelectContent position="item-aligned">
							{selectOptions.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</Field>
			)}
		/>
	);
}

export default SelectInput;
