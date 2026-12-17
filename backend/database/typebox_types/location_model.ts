import type { Static } from "elysia";
import { t } from "elysia";

import { paginationProperties, paginationRequestProperties, uuid } from "./utility_types";

export const latitudeField = t.Number({
	minimum: -90,
	maximum: 90,
	description: "WGS 84 latitude in decimal degrees (-90 to 90)",
	examples: [27.6766],
});

export const longitudeField = t.Number({
	minimum: -180,
	maximum: 180,
	description: "WGS 84 longitude in decimal degrees (-180 to 180)",
	examples: [85.3142],
});

const slugField = (description: string, example: string) =>
	t.String({
		minLength: 1,
		maxLength: 80,
		pattern: "^[a-z0-9]+(?:[-_][a-z0-9]+)*$",
		description,
		examples: [example],
	});

const countryCodeField = t.String({
	minLength: 2,
	maxLength: 2,
	default: "NP",
	description: "ISO 3166-1 alpha-2 country code",
	examples: ["NP"],
});

export const geoJsonPositionSchema = t.Tuple([longitudeField, latitudeField], {
	description: "GeoJSON [longitude, latitude] coordinate pair (SRID 4326)",
});

export const geoJsonMultiPolygonSchema = t.Object(
	{
		type: t.Literal("MultiPolygon"),
		coordinates: t.Array(t.Array(t.Array(geoJsonPositionSchema)), {
			description:
				"Array of polygons, each containing linear rings of [longitude, latitude] positions",
		}),
	},
	{ description: "GeoJSON MultiPolygon administrative boundary (SRID 4326)" },
);

export const municipalitySummarySchema = t.Object(
	{
		id: uuid("Unique identifier of the municipality"),
		slug: slugField("URL and filter slug for the municipality", "lalitpur"),
		name: t.String({
			minLength: 1,
			maxLength: 150,
			description: "Full official municipality name",
			examples: ["Lalitpur Metropolitan City"],
		}),
		shortName: t.String({
			minLength: 1,
			maxLength: 80,
			description: "Compact display label for locality selectors",
			examples: ["Lalitpur Metro"],
		}),
		regionName: t.Nullable(
			t.String({
				maxLength: 120,
				description: "Broader valley or metropolitan region name",
				examples: ["Kathmandu Valley"],
			}),
		),
		centerLatitude: latitudeField,
		centerLongitude: longitudeField,
		totalWards: t.Integer({
			minimum: 1,
			description: "Total number of wards in the municipality",
			examples: [29],
		}),
	},
	{ description: "Compact municipality summary for locality selectors and embedded issue views" },
);

export const municipalitySchema = t.Object(
	{
		id: uuid("Unique identifier of the municipality"),
		slug: slugField("Unique URL/filter slug for the municipality", "lalitpur"),
		name: t.String({
			minLength: 1,
			maxLength: 150,
			description: "Full official name of the municipality",
			examples: ["Lalitpur Metropolitan City"],
		}),
		shortName: t.String({
			minLength: 1,
			maxLength: 80,
			description: "Compact display label for header and filter chips",
			examples: ["Lalitpur Metro"],
		}),
		regionName: t.Nullable(
			t.String({
				maxLength: 120,
				description: "Broader valley or metropolitan region",
				examples: ["Kathmandu Valley"],
			}),
		),
		countryCode: countryCodeField,
		centerLatitude: latitudeField,
		centerLongitude: longitudeField,
		boundaryGeog: t.Optional(t.Nullable(geoJsonMultiPolygonSchema)),
		totalWards: t.Integer({
			minimum: 1,
			description: "Total administrative wards within the municipality",
			examples: [29],
		}),
		isActive: t.Boolean({
			default: true,
			description: "Whether the municipality is active and visible in selectors",
		}),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Municipality administrative jurisdiction record" },
);

export const wardSummarySchema = t.Object(
	{
		id: uuid("Unique identifier of the ward"),
		municipalityId: uuid("Parent municipality identifier"),
		wardNumber: t.Integer({
			minimum: 1,
			description: "Numeric ward number within the municipality",
			examples: [3, 4],
		}),
		neighborhoodLabel: t.String({
			minLength: 1,
			maxLength: 160,
			description: "Human-readable neighborhood names covered by the ward",
			examples: ["Pulchowk & Jhamsikhel", "Jawalakhel"],
		}),
		officeDeskName: t.Nullable(
			t.String({
				maxLength: 160,
				description: "Default municipal office desk label for this ward",
				examples: ["Ward 4 Infrastructure Desk"],
			}),
		),
		centerLatitude: t.Nullable(latitudeField),
		centerLongitude: t.Nullable(longitudeField),
	},
	{ description: "Compact ward summary for dropdowns, filters, and embedded issue cards" },
);

export const wardSchema = t.Object(
	{
		id: uuid("Unique identifier of the ward"),
		municipalityId: uuid("Parent municipality identifier"),
		wardNumber: t.Integer({
			minimum: 1,
			description: "Numeric ward identifier unique within its municipality",
			examples: [3, 4],
		}),
		neighborhoodLabel: t.String({
			minLength: 1,
			maxLength: 160,
			description: "Human-readable locality names in this ward",
			examples: ["Pulchowk & Jhamsikhel"],
		}),
		officeDeskName: t.Nullable(
			t.String({
				maxLength: 160,
				description: "Default municipal desk label handling issues in this ward",
				examples: ["Ward 4 Infrastructure Desk"],
			}),
		),
		centerLatitude: t.Nullable(latitudeField),
		centerLongitude: t.Nullable(longitudeField),
		boundaryGeog: t.Optional(t.Nullable(geoJsonMultiPolygonSchema)),
		isActive: t.Boolean({
			default: true,
			description: "Whether the ward is active in ward selectors",
		}),
		createdAt: t.Date(),
		updatedAt: t.Date(),
	},
	{ description: "Administrative ward subdivision record" },
);

export const wardDetailSchema = t.Object(
	{
		...wardSchema.properties,
		municipality: municipalitySummarySchema,
	},
	{ description: "Ward record enriched with its parent municipality summary" },
);

export const municipalityWithWardsSchema = t.Object(
	{
		...municipalitySchema.properties,
		wards: t.Array(wardSummarySchema, {
			description: "Active administrative wards belonging to this municipality",
		}),
	},
	{ description: "Municipality record with its nested ward list" },
);

export const createMunicipalityBodySchema = t.Object(
	{
		slug: slugField("Unique URL/filter slug for the municipality", "lalitpur"),
		name: t.String({
			minLength: 2,
			maxLength: 150,
			description: "Full official municipality name",
			examples: ["Lalitpur Metropolitan City"],
		}),
		shortName: t.String({
			minLength: 2,
			maxLength: 80,
			description: "Compact display label",
			examples: ["Lalitpur Metro"],
		}),
		regionName: t.Optional(
			t.Nullable(
				t.String({
					maxLength: 120,
					description: "Broader valley or metropolitan region",
					examples: ["Kathmandu Valley"],
				}),
			),
		),
		countryCode: t.Optional(countryCodeField),
		centerLatitude: latitudeField,
		centerLongitude: longitudeField,
		boundaryGeog: t.Optional(t.Nullable(geoJsonMultiPolygonSchema)),
		totalWards: t.Integer({
			minimum: 1,
			description: "Total ward count",
			examples: [29],
		}),
		isActive: t.Optional(t.Boolean({ default: true })),
	},
	{ description: "Request body for creating a new municipality" },
);

export const updateMunicipalityBodySchema = t.Object(
	{
		slug: t.Optional(slugField("Updated URL/filter slug", "lalitpur")),
		name: t.Optional(t.String({ minLength: 2, maxLength: 150 })),
		shortName: t.Optional(t.String({ minLength: 2, maxLength: 80 })),
		regionName: t.Optional(t.Nullable(t.String({ maxLength: 120 }))),
		countryCode: t.Optional(countryCodeField),
		centerLatitude: t.Optional(latitudeField),
		centerLongitude: t.Optional(longitudeField),
		boundaryGeog: t.Optional(t.Nullable(geoJsonMultiPolygonSchema)),
		totalWards: t.Optional(t.Integer({ minimum: 1 })),
		isActive: t.Optional(t.Boolean()),
	},
	{ description: "Request body for updating an existing municipality" },
);

export const municipalityQuerySchema = t.Object(
	{
		isActive: t.Optional(
			t.Boolean({
				description: "Filter municipalities by active status",
				examples: [true],
			}),
		),
		searchQuery: t.Optional(
			t.String({
				maxLength: 150,
				description: "Search municipalities by name, short name, or region",
				examples: ["Lalitpur"],
			}),
		),
		includeBoundary: t.Optional(
			t.Boolean({
				default: false,
				description: "Include GeoJSON boundary polygons in the response",
			}),
		),
		...paginationRequestProperties,
	},
	{ description: "Query parameters for listing municipalities" },
);

export const municipalityListResponseSchema = t.Object(
	{
		data: t.Array(municipalitySchema),
		...paginationProperties,
	},
	{ description: "Paginated list of municipalities" },
);

export const createWardBodySchema = t.Object(
	{
		municipalityId: uuid("Parent municipality identifier"),
		wardNumber: t.Integer({
			minimum: 1,
			description: "Numeric ward number within the municipality",
			examples: [3],
		}),
		neighborhoodLabel: t.String({
			minLength: 2,
			maxLength: 160,
			description: "Human-readable locality names",
			examples: ["Pulchowk & Jhamsikhel"],
		}),
		officeDeskName: t.Optional(
			t.Nullable(
				t.String({
					maxLength: 160,
					description: "Default municipal desk label",
					examples: ["Ward 3 Infrastructure Desk"],
				}),
			),
		),
		centerLatitude: t.Optional(t.Nullable(latitudeField)),
		centerLongitude: t.Optional(t.Nullable(longitudeField)),
		boundaryGeog: t.Optional(t.Nullable(geoJsonMultiPolygonSchema)),
		isActive: t.Optional(t.Boolean({ default: true })),
	},
	{ description: "Request body for creating a new ward" },
);

export const updateWardBodySchema = t.Object(
	{
		wardNumber: t.Optional(t.Integer({ minimum: 1 })),
		neighborhoodLabel: t.Optional(t.String({ minLength: 2, maxLength: 160 })),
		officeDeskName: t.Optional(t.Nullable(t.String({ maxLength: 160 }))),
		centerLatitude: t.Optional(t.Nullable(latitudeField)),
		centerLongitude: t.Optional(t.Nullable(longitudeField)),
		boundaryGeog: t.Optional(t.Nullable(geoJsonMultiPolygonSchema)),
		isActive: t.Optional(t.Boolean()),
	},
	{ description: "Request body for updating an existing ward" },
);

export const wardQuerySchema = t.Object(
	{
		municipalityId: t.Optional(uuid("Filter wards by parent municipality")),
		isActive: t.Optional(
			t.Boolean({
				description: "Filter wards by active status",
				examples: [true],
			}),
		),
		searchQuery: t.Optional(
			t.String({
				maxLength: 160,
				description: "Search wards by neighborhood label or desk name",
				examples: ["Pulchowk"],
			}),
		),
		includeBoundary: t.Optional(
			t.Boolean({
				default: false,
				description: "Include GeoJSON boundary polygons in the response",
			}),
		),
		...paginationRequestProperties,
	},
	{ description: "Query parameters for listing wards" },
);

export const resolveLocationQuerySchema = t.Object(
	{
		latitude: latitudeField,
		longitude: longitudeField,
	},
	{ description: "Query parameters to auto-resolve a GPS pin to its municipality and ward" },
);

export const resolvedLocationResponseSchema = t.Object(
	{
		municipality: t.Nullable(municipalitySummarySchema),
		ward: t.Nullable(wardSummarySchema),
	},
	{ description: "Resolved municipality and ward containing the given GPS coordinates" },
);

export const wardListResponseSchema = t.Object(
	{
		data: t.Array(wardSchema),
		...paginationProperties,
	},
	{ description: "Paginated list of wards" },
);

export type GeoJsonPosition = Static<typeof geoJsonPositionSchema>;
export type GeoJsonMultiPolygon = Static<typeof geoJsonMultiPolygonSchema>;
export type MunicipalitySummary = Static<typeof municipalitySummarySchema>;
export type Municipality = Static<typeof municipalitySchema>;
export type MunicipalityWithWards = Static<typeof municipalityWithWardsSchema>;
export type CreateMunicipalityBody = Static<typeof createMunicipalityBodySchema>;
export type UpdateMunicipalityBody = Static<typeof updateMunicipalityBodySchema>;
export type MunicipalityQuery = Static<typeof municipalityQuerySchema>;
export type MunicipalityListResponse = Static<typeof municipalityListResponseSchema>;

export type WardSummary = Static<typeof wardSummarySchema>;
export type Ward = Static<typeof wardSchema>;
export type WardDetail = Static<typeof wardDetailSchema>;
export type CreateWardBody = Static<typeof createWardBodySchema>;
export type UpdateWardBody = Static<typeof updateWardBodySchema>;
export type WardQuery = Static<typeof wardQuerySchema>;
export type ResolveLocationQuery = Static<typeof resolveLocationQuerySchema>;
export type ResolvedLocationResponse = Static<typeof resolvedLocationResponseSchema>;
export type WardListResponse = Static<typeof wardListResponseSchema>;
