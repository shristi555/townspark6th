import Elysia, { t } from "elysia";

import {
	buildOrderByFieldEnum,
	buildSearchFieldEnum,
	buildSearchFilterSchema,
} from "./search_filters";
import {
	baseInsertSchemaProperties,
	baseSelectSchemaProperties,
	buildUpdateSchema,
	listOfObject,
	latLongSchema,
	Ref,
	uuid,
	withPagination,
	type Infer,
} from "./utility_types";

const wardCoreProperties = {
	name: t.String({
		description: "The name of the ward",
		examples: ["Ward 1"],
	}),
	location: Ref(latLongSchema),
};

const baseWardSchemaProperties = {
	municipalityId: uuid("municipality of the ward"),
	...wardCoreProperties,
};

export const wardSchema = t.Object(
	{
		...baseSelectSchemaProperties,
		...baseWardSchemaProperties,
	},
	{ $id: "Ward", description: "A ward of a municipality" },
);
export type Ward = Infer<typeof wardSchema>;

export const wardInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		...baseWardSchemaProperties,
	},
	{ $id: "WardInsertBody", description: "The payload to give when creating a new ward" },
);
export type WardInsertBody = Infer<typeof wardInsertSchema>;

export const wardUpdateSchema = buildUpdateSchema(wardInsertSchema);
export type WardUpdateBody = Infer<typeof wardUpdateSchema>;

/// ward given while creating a municipality, the municipality is not created yet, so no municipalityId
export const municipalityWardInsertSchema = t.Object(
	{
		...baseInsertSchemaProperties,
		...wardCoreProperties,
	},
	{
		$id: "MunicipalityWardInsertBody",
		description: "A ward to be created together with its municipality",
	},
);

export const municipalityWardInsertListSchema = listOfObject(municipalityWardInsertSchema);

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

		wards: Ref(municipalityWardInsertListSchema),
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

export const wardListSchema = listOfObject(wardSchema);

export const wardSearchResultSchema = withPagination(wardSchema);
export type WardSearchResult = Infer<typeof wardSearchResultSchema>;

export const wardDetailsSchema = t.Object(
	{
		...wardSchema.properties,
		municipality: Ref(municipalitySchema),
	},
	{ $id: "WardDetails", description: "A ward together with its parent municipality" },
);
export type WardDetails = Infer<typeof wardDetailsSchema>;

export const municipalityDetailsSchema = t.Object(
	{
		...municipalitySchema.properties,
		wards: Ref(wardListSchema),
	},
	{ $id: "MunicipalityDetails", description: "A municipality with all of its wards" },
);

export type MunicipalityDetails = Infer<typeof municipalityDetailsSchema>;


export const municipalitySearchFields = ["name"] as const;
export type MunicipalitySearchFields = (typeof municipalitySearchFields)[number];

export const municipalityOrderByFields = ["name", "created_at"] as const;
export type MunicipalityOrderByFields = (typeof municipalityOrderByFields)[number];

export const municipalitySearchFieldSchema = buildSearchFieldEnum(municipalitySearchFields, {
	itemName: "municipality",
});

export const municipalityOrderByFieldSchema = buildOrderByFieldEnum(municipalityOrderByFields, {
	itemName: "municipality",
});

export const municipalitySearchFilterSchema = buildSearchFilterSchema({
	itemName: "municipality",
	searchFields: municipalitySearchFieldSchema,
	orderByFields: municipalityOrderByFieldSchema,
	queryExamples: ["Itahari"],
});
export type MunicipalitySearchFilter = Infer<typeof municipalitySearchFilterSchema>;
export type MunicipalitySearchFilterTSchema = typeof municipalitySearchFilterSchema;

export const wardSearchFields = ["name", "municipality_name"] as const;
export type WardSearchFields = (typeof wardSearchFields)[number];

export const wardOrderByFields = ["name", "created_at"] as const;
export type WardOrderByFields = (typeof wardOrderByFields)[number];

export const wardSearchFieldSchema = buildSearchFieldEnum(wardSearchFields, {
	itemName: "ward",
});

export const wardOrderByFieldSchema = buildOrderByFieldEnum(wardOrderByFields, {
	itemName: "ward",
});

export const wardSearchFilterSchema = buildSearchFilterSchema({
	itemName: "ward",
	searchFields: wardSearchFieldSchema,
	orderByFields: wardOrderByFieldSchema,
	queryExamples: ["Ward 1"],
});
export type WardSearchFilter = Infer<typeof wardSearchFilterSchema>;
export type WardSearchFilterTSchema = typeof wardSearchFilterSchema;

export const locationElysiaModels = new Elysia({
	name: "location-models",
}).model({
	Ward: wardSchema,
	WardList: wardListSchema,
	WardSearchResult: wardSearchResultSchema,
	WardDetails: wardDetailsSchema,
	WardInsertBody: wardInsertSchema,
	WardUpdateBody: wardUpdateSchema,
	MunicipalityWardInsertBody: municipalityWardInsertSchema,
	MunicipalityWardInsertBodyList: municipalityWardInsertListSchema,
	MunicipalityInsertBody: municipalityInsertSchema,
	MunicipalityUpdateBody: municipalityUpdateSchema,
	Municipality: municipalitySchema,
	MunicipalitySearchResult: municipalitySearchResultSchema,
	MunicipalityDetails: municipalityDetailsSchema,
	// search filters
	MunicipalitySearchFilter: municipalitySearchFilterSchema,
	MunicipalitySearchField: municipalitySearchFieldSchema,
	MunicipalityOrderByField: municipalityOrderByFieldSchema,

	// search filters
	WardSearchFilter: wardSearchFilterSchema,
	WardSearchField: wardSearchFieldSchema,
	WardOrderByField: wardOrderByFieldSchema,
});
