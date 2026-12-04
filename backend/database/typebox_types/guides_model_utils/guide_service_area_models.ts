import { type Static, t } from "elysia";
import { timestampSelectColumns } from "../base_models";
import { uuid } from "../utility_types";

export const baseGuideServiceAreaSchema = t.Object({
  // guide id is auto inferred from auth session and  id: uuid("The id of service area"),  differs per operation
  name: t.String({
    description: "The name of the service area",
  }),

  perDayPrice: t.Number({
    description: "The price of the service area per day",
  }),
});
export type BaseGuideServiceArea = Static<typeof baseGuideServiceAreaSchema>;

export const guideServiceAreaInsertSchema = t.Object({
  ...baseGuideServiceAreaSchema.properties,
});
export type GuideServiceAreaInsert = Static<typeof guideServiceAreaInsertSchema>;

export const guideServiceAreaSelectSchema = t.Object({
  ...baseGuideServiceAreaSchema.properties,
  ...timestampSelectColumns,
  id: uuid("The id of the service area"),
  guideId: uuid("The id of the guide"),
});
export type GuideServiceAreaSelect = Static<typeof guideServiceAreaSelectSchema>;

export const guideServiceAreaUpdateSchema = baseGuideServiceAreaSchema; // the id is given in url params and guide id is inferred
export type GuideServiceAreaUpdate = Static<typeof guideServiceAreaUpdateSchema>;

export const guideServiceAreaArray = t.Array(guideServiceAreaSelectSchema, {
  description: "An array of service areas for the guide",
});

export type GuideServiceAreaArray = Static<typeof guideServiceAreaArray>;
