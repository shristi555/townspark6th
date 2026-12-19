import { t } from "elysia";

import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	buildUpdateSchema,
	latLongSchema,
	Ref,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

const baseWardSchemaProperties = {
	municipalityId: uuid("municipality of the ward"),
	name: t.String({
		description: "The name of the ward",
		examples: ["Ward 1"],
	}),
	location: Ref(latLongSchema),
};

export const wardSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		...baseWardSchemaProperties,
	},
	{ $id: "Ward", description: "A ward of a municipality" },
);
export type Ward = Infer<typeof wardSchema>;

export const wardInsertSchema = t.Object({
	...baseInsertSchemaProperties,
	...baseWardSchemaProperties,
});
export type WardInsertBody = Infer<typeof wardInsertSchema>;

export const wardUpdateSchema = buildUpdateSchema(wardInsertSchema);
export type WardUpdateBody = Infer<typeof wardUpdateSchema>;

const baseMunicipalitySchema = t.Object({
	name: t.String({
		maxLength: 150,
		description: "The name of the municipality",
		examples: ["Itahari Sub-Metropolitan City"],
	}),
	location: Ref(latLongSchema),
});

export const municipalityInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		...baseMunicipalitySchema.properties,

		wards: t.Array(Ref(wardInsertSchema)),
	},
	{
		$id: "MunicipalityInsertBody",
		description: "The payload to give when creating a new municipality",
	},
);
export type MunicipalityInsertBody = Infer<typeof municipalityInsertSchema>;

export const municipalityUpdateSchema = buildUpdateSchema(municipalityInsertSchema);
export type MunicipalityUpdateBody = Infer<typeof municipalityUpdateSchema>;

export const municipalitySchema = t.Object(
	{ ...baseSelectSchemaProperties, ...baseMunicipalitySchema.properties },
	{ $id: "Municipality", description: "A municipality" },
);
export type Municipality = Infer<typeof municipalitySchema>;

export const municipalitySearchResultSchema = withPagination(municipalitySchema);
export type MunicipalitySearchResult = Infer<typeof municipalitySearchResultSchema>;

export const municipalityDetailsSchema = t.Object({
	...municipalitySchema.properties,
	wards: t.Array(Ref(wardSchema)),
});

export type MunicipalityDetails = Infer<typeof municipalityDetailsSchema>;
