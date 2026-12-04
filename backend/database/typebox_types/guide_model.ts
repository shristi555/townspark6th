import { type Static, t } from "elysia";
import { timestampSelectColumns, timestampUpdateColumns } from "./base_models";
import { possibleGuideApplicationStatus } from "./enums_possible_values";
import {
  guideDocumentInsertSchema,
  guideDocumentSelectSchema,
  guidePayoutInfoInsertSchema,
  guidePayoutInfoSelectSchema,
  guideServiceAreaArray,
  guideServiceAreaInsertSchema,
} from "./guides_model_utils";
import { paginationProperties, uuid } from "./utility_types";

export * from "./guides_model_utils";

export const baseGuideSchema = t.Object({
  knownLanguages: t.String({
    description:
      "A comma separated list of languages the guide knows, (e.g. 'English, Nepali, Hindi')",
    examples: ["English, Nepali, Hindi", "French, Spanish"],
  }),

  bio: t.String({
    description: "The bio of the guide, (must be at least 10 characters long)",
    minLength: 10,
    error: "Bio must be at least 10 characters long",
  }),

  yearsOfExperience: t.Optional(
    t.Number({
      default: 0,
      description: "The years of experience of work as guide",
    }),
  ),
});

export const guideInsertSchema = t.Object({
  ...baseGuideSchema.properties,

  ...guideDocumentInsertSchema.properties,
  ...guidePayoutInfoInsertSchema.properties,
  serviceAreas: t.Array(guideServiceAreaInsertSchema, {
    description: "The list of service areas the guide provides service for",
  }),
});
export type GuideInsert = Static<typeof guideInsertSchema>;

export const guideSchema = t.Object({
  ...baseGuideSchema.properties,
  ...timestampSelectColumns,

  userId: t.String({
    description: "The id of the user who is the guide",
  }),

  id: uuid("the uuid of the guide"),

  serviceAreaTags: t.String({
    description: "This is a comma separated list of service areas.",
    examples: ["Kathmandu, Pokhara, Chitwan"],
  }),
  name: t.String({
    description: "The name of the guide",
  }),

  status: t.UnionEnum(possibleGuideApplicationStatus, {
    description: "The status of the guide application",
  }),
});
export type Guide = Static<typeof guideSchema>;

export const guideArraySchema = t.Object({
  data: t.Array(
    t.Object({
      ...guideSchema.properties,
      serviceAreas: guideServiceAreaArray,
    }),
  ),
  ...paginationProperties,
});
export type GuideArray = Static<typeof guideArraySchema>;

// self models contains sensitive fields information too
export const guideSelfSelectSchema = t.Object({
  ...guideSchema.properties,
  documents: guideDocumentSelectSchema,
  payoutInfo: guidePayoutInfoSelectSchema,
  rejectionOrSuspensionReason: t.Nullable(
    t.String({
      description:
        "The reason for the guide application rejection or suspension, (available only when the application is rejected or suspended)",
    }),
  ),

  serviceAreas: guideServiceAreaArray,
});

export type GuideSelfSelect = Static<typeof guideSelfSelectSchema>;

export const guideUpdateSchema = t.Partial(
  t.Object({
    ...guideSchema.properties,

    /// if updating must pass a valid object or else keep it optional
    serviceAreas: t.Optional(
      t.Array(guideServiceAreaInsertSchema, {
        description:
          "The list of service areas the guide provides service for, (if not given then no change is made to the service areas)",
      }),
    ),

    ...timestampUpdateColumns,
  }),
);
export type GuideUpdate = Static<typeof guideUpdateSchema>;
