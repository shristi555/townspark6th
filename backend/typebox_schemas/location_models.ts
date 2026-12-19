import { t, type Static } from "elysia";

import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	buildUpdateSchema,
	latLongSchema,
	Ref,
	uuid,
} from "./utility_types";

const baseMunicipalitySchema = t.Object({
	name: t.String({
		maxLength: 150,
		description: "The name of the municipality",
		examples: ["Itahari Sub-Metropolitan City"],
	}),
	location: Ref(latLongSchema),
});

export const municipalityInsertSchema = t.Object(
	{ ...baseInsertSchemaProperties, ...baseMunicipalitySchema.properties },
	{
		$id: "MunicipalityInsertBody",
		description: "The payload to give when creating a new municipality",
	},
);
export type MunicipalityInsertBody = Static<typeof municipalityInsertSchema>;

export const municipalityUpdateSchema = buildUpdateSchema(municipalityInsertSchema);
export type MunicipalityUpdateBody = Static<typeof municipalityUpdateSchema>;

export const municipalitySelectSchema = t.Object(
	{ ...baseSelectSchemaProperties, ...baseMunicipalitySchema.properties },
	{ $id: "Municipality", description: "A municipality" },
);
export type Municipality = Static<typeof municipalitySelectSchema>;

const baseWardSchema = t.Object({
	municipalityId: uuid("municipality of the ward"),
	name: t.String({
		description: "The name of the ward",
		examples: ["Ward 1"],
	}),
	location: Ref(latLongSchema),
});

export const wardInsertSchema = t.Object(
	{ ...baseInsertSchemaProperties, ...baseWardSchema.properties },
	{ $id: "WardInsertBody", description: "The payload to give when creating a new ward" },
);
export type WardInsertBody = Static<typeof wardInsertSchema>;

export const wardUpdateSchema = buildUpdateSchema(wardInsertSchema);
export type WardUpdateBody = Static<typeof wardUpdateSchema>;

export const wardSelectSchema = t.Object(
	{ ...baseSelectSchemaProperties, ...baseWardSchema.properties },
	{ $id: "Ward", description: "A ward of a municipality" },
);
export type Ward = Static<typeof wardSelectSchema>;
