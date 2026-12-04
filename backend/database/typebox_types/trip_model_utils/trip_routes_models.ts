import { type Static, t } from "elysia";

export const latitudeSchema = t.Number({
  description: "The latitude of the location, must be between -90 and 90",
  minimum: -90,
  maximum: 90,
  examples: [27.7172, -13.1631],
});

export const longitudeSchema = t.Number({
  description: "The longitude of the location, must be between -180 and 180",
  minimum: -180,
  maximum: 180,
  examples: [85.324, -72.545],
});

export const coordinatesSchema = t.Tuple([longitudeSchema, latitudeSchema], {
  description:
    "The coordinates of a place, in (longitude, latitude) format, dont pass as normal human, (latitude, longitude) format",
});
export type Coordinates = Static<typeof coordinatesSchema>;

export const baseTripRouteSchema = t.Object({
  name: t.String(),
  coordinates: coordinatesSchema,
});

export type BaseTripRoute = Static<typeof baseTripRouteSchema>;

export const tripRoutesSchema = t.Array(baseTripRouteSchema, {
  description: "The routes of the trip to the destination",
});

export type TripRoutes = Static<typeof tripRoutesSchema>;
