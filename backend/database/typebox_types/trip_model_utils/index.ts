import { type Static, t } from "elysia";
import { fileInsert, fileSelect, multipleFileInsert, multipleFileSelect } from "../utility_types";
import { dayWiseScheduleSchema } from "./day_wise_schedule";
import { tripOverviewSchema } from "./trip_overview_models";
import { tripRoutesSchema } from "./trip_routes_models";

export const tripInfoSchema = t.Object({
  name: t.String({
    description:
      "The name of the trip, like 'Everest Base Camp Trek', 'Annapurna Circuit Trek', etc.",
    minLength: 3,
    error: "Name must be at least 3 characters long",
    examples: ["Everest Base Camp Trek", "Annapurna Circuit Trek"],
  }),

  description: t.String({
    description: "The more detailed description of the trip.(in markdown format)",
    minLength: 10,
    error: "Description must be at least 10 characters long",
    examples: [
      "A trek to the base camp of the world's highest mountain, Mount Everest.",
      "A trek around the Annapurna massif, passing through beautiful landscapes and villages.",
    ],
  }),
});
export type TripInfo = Static<typeof tripInfoSchema>;

/**
 * The overall combination of all schemas
 */
export const baseTripSchema = t.Object({
  overview: t.Optional(tripOverviewSchema),
  schedule: t.Optional(dayWiseScheduleSchema),
  routes: t.Optional(tripRoutesSchema),
  ...tripInfoSchema.properties,
});

export type BaseTrip = Static<typeof baseTripSchema>;

export * from "./day_wise_schedule";
export * from "./destination_information_models";
export * from "./trip_overview_models";
export * from "./trip_routes_models";

export const tripInsertSchema = t.Object({
  ...baseTripSchema.properties,

  featuredImage: t.File({
    description: "The featured image of the trip",
  }),
  additionalImages: t.Files({
    description: "The additional images of the trip",
  }),
});
export type TripInsert = Static<typeof tripInsertSchema>;

export const tripSelectSchema = t.Object({
  ...baseTripSchema.properties,

  featuredImage: fileSelect("The featured image of the trip"),
  additionalImages: multipleFileSelect("The additional images of the trip"),
});

export type TripSelect = Static<typeof tripSelectSchema>;
export const baseTripUpdateSchema = t.Partial(baseTripSchema);

export const tripUpdateSchema = t.Object({
  ...baseTripUpdateSchema.properties,
  // images must be resend in the update too for now
  additionalImages: multipleFileInsert("During update also it is mandatory"),
  featuredImage: fileInsert("During update also it is mandatory"),
});

export type TripUpdate = Static<typeof tripUpdateSchema>;
