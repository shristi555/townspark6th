import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import dynamic from "next/dynamic";
import { type Control, type FieldPath, type FieldValues, Controller } from "react-hook-form";

// We dynamically import the map to avoid SSR issues with Leaflet
const InteractiveMapSSR = dynamic(() => import("./interactive-map-ssr"), {
	ssr: false,
	loading: () => (
		<div className="w-full h-[300px] rounded-md border border-border flex items-center justify-center bg-muted/20">
			<span className="text-muted-foreground animate-pulse">Loading map...</span>
		</div>
	),
});

export interface InteractiveMapInputProps<TFieldValues extends FieldValues> {
	name: FieldPath<TFieldValues>;
	control: Control<TFieldValues>;
	label: string;
	description?: string;
	disabled?: boolean;
}

export default function InteractiveMapInput<TFieldValues extends FieldValues>({
	name,
	control,
	label,
	description,
	disabled,
}: InteractiveMapInputProps<TFieldValues>) {
	return (
		<Controller
			name={name}
			control={control}
			render={({ field, fieldState }) => (
				<Field data-invalid={fieldState.invalid}>
					<FieldLabel htmlFor={field.name}>{label}</FieldLabel>
					<div
						id={field.name}
						className={
							fieldState.invalid ? "border-destructive rounded-md border" : ""
						}>
						<InteractiveMapSSR
							value={field.value}
							onChange={field.onChange}
							disabled={disabled}
						/>
					</div>
					{description && <FieldDescription>{description}</FieldDescription>}
					{fieldState.invalid && <FieldError errors={[fieldState.error]} />}
				</Field>
			)}
		/>
	);
}
