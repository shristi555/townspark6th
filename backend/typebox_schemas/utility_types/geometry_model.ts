import Elysia, { t, type Static } from "elysia";

import { numericValue } from "./number_model_utils";
import { Ref } from "./reference_utility";

export const EARTH_RADIUS_METERS = 6_371_008.8;
export const MAX_RADIUS_METERS = 20_003_932; // Half Earth's circumference

export const latitudeSchema = numericValue({
	minimum: -90,
	maximum: 90,
	error: "Latitude must be between -90 and 90 degrees",
	$id: "Latitude",
});

export type Latitude = Static<typeof latitudeSchema>;

export const longitudeSchema = numericValue({
	minimum: -180,
	maximum: 180,
	error: "Longitude must be between -180 and 180 degrees",
	$id: "Longitude",
});

export type Longitude = Static<typeof longitudeSchema>;

export const earthRadiusSchema = numericValue({
	minimum: 0,
	maximum: EARTH_RADIUS_METERS,
	error: "Radius cannot exceed half Earth's circumference (in meters) and must be positive",
	$id: "EarthRadius",
});

export const latLongSchema = t.Tuple([Ref(latitudeSchema), Ref(longitudeSchema)], {
	$id: "LatLong",
});

// export const longLatSchema = t.Tuple([Ref(longitudeSchema), Ref(latitudeSchema)], {
// 	$id: "LongLat",
// });

export type LatLong = Static<typeof latLongSchema>;
// export type LongLat = Static<typeof longLatSchema>;

export const multiPointGisSchema = t.Array(Ref(latLongSchema), { $id: "MultiPointGis" });

export type MultiPointGis = Static<typeof multiPointGisSchema>;

export const geometryElysiaModels = new Elysia({
	name: "geometry-models",
}).model({
	Latitude: latitudeSchema,
	Longitude: longitudeSchema,
	EarthRadius: earthRadiusSchema,
	LatLong: latLongSchema,

	// LONG LAT is no longer there it caused confusion, and we have consistent pattern now
	// LongLat: longLatSchema,

	MultiPointGis: multiPointGisSchema,
});
