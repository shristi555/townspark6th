"use client";

import { CalendarIcon } from "lucide-react";
import { type DateRange } from "react-day-picker";
import { type Control, type FieldPath, type FieldValues, Controller } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
// Import your lightweight native formatters from your utility file
import { formatDate, formatDateRange } from "@/lib/utils";

export interface TszRangeInputProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues>,
> {
	name: TName;
	control: Control<TFieldValues>;
	label: string;
	description?: string;
}

function TszRangeInput<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>({
	name,
	control,
	label,
	description,
}: TszRangeInputProps<TFieldValues, TName>) {
	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => {
				// Assert the incoming value matches the TstzRange schema shape
				const incomingValue = field.value as Partial<TstzRange> | undefined;

				const dateObj: DateRange | undefined = incomingValue?.start
					? {
							from: new Date(incomingValue.start),
							to: incomingValue.end ? new Date(incomingValue.end) : undefined,
						}
					: undefined;

				return (
					<Field data-invalid={fieldState.invalid} className="w-full">
						<FieldLabel htmlFor={name}>{label}</FieldLabel>
						<Popover>
							<PopoverTrigger asChild>
								<Button
									variant="outline"
									id={name}
									className={`w-full justify-start text-left font-normal ${
										!dateObj ? "text-muted-foreground" : ""
									} ${fieldState.invalid ? "border-destructive" : ""}`}>
									<CalendarIcon className="mr-2 h-4 w-4" />

									{/* Native Formatting Block */}
									{dateObj?.from ? (
										dateObj.to ? (
											formatDateRange(dateObj.from, dateObj.to)
										) : (
											formatDate(dateObj.from)
										)
									) : (
										<span>Pick a date range</span>
									)}
								</Button>
							</PopoverTrigger>
							<PopoverContent className="w-auto p-0" align="start">
								<Calendar
									mode="range"
									defaultMonth={dateObj?.from}
									selected={dateObj}
									onSelect={(range) => {
										if (!range) {
											field.onChange(undefined);
											return;
										}
										// Emit exact TstzRange signature required by TypeBox
										field.onChange({
											start: range.from?.toISOString(),
											end: range.to?.toISOString(),
										});
									}}
									numberOfMonths={2}
								/>
							</PopoverContent>
						</Popover>
						{description && <FieldDescription>{description}</FieldDescription>}
						{fieldState.invalid && fieldState.error && (
							<FieldError errors={[fieldState.error]} />
						)}
					</Field>
				);
			}}
		/>
	);
}

export default TszRangeInput;
