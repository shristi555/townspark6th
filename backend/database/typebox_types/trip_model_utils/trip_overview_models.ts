import { type Static, t } from "elysia";

function _buildOptions(min?: number, max?: number, label?: "minimum" | "maximum") {
  if (min && max && min > max) {
    throw new Error(`Invalid range: min (${min}) cannot be greater than max (${max})`);
  }

  return {
    minimum: min,
    maximum: max,
    description: `The ${label} value, must be between ${min} and ${max}`,
    examples: [label === "minimum" ? min : max],
    error: `The ${label} value must be between ${min} and ${max}`,
  };
}

const possibleDifficultyLevels = ["Easy", "Medium", "Hard", "Extreme"] as const;
export type DifficultyLevel = (typeof possibleDifficultyLevels)[number];

export const difficultyLevelSchema = t.UnionEnum(possibleDifficultyLevels, {
  description: "The difficulty level of the trip to the destination",
});

/**
 * Creates a schema for a range of values between a minimum and maximum.
 * @param min The minimum value.
 * @param max The maximum value.
 * @param description The description of the range.
 * @returns The schema for the range.
 */
function maxMinRange(min?: number, max?: number, description?: string) {
  const objectExamples = [
    { min: 1, max: 5 },
    { min: 2, max: 10 },
  ];

  return t.Object(
    {
      min: t.Number(_buildOptions(min, max, "minimum")),
      max: t.Number(_buildOptions(min, max, "maximum")),
    },
    {
      maxProperties: 2,
      minProperties: 2,
      description:
        description ??
        `An object with min and max properties, where min is between ${min} and ${max}, and max is between ${min} and ${max}`,
      examples: objectExamples,
    },
  );
}

const possibleBestSeasons = [
  "Spring",
  "Summer",
  "Autumn",
  "Winter",
  "Monsoon",
  "Rainy",

  // between seasons names, must be valid like between "Spring" and "Summer" or "Autumn" and "Winter" not like "Spring" and "Winter" as winter cant come after spring, so it must be in order of seasons
  "Late Spring",
  "Early Summer",
  "Late Summer",
  "Early Autumn",
  "Late Autumn",
  "Early Winter",
  "Late Winter",
  "Early Monsoon",
  "Late Monsoon",
  "Early Rainy",
  "Late Rainy",
] as const;
export type BestSeason = (typeof possibleBestSeasons)[number];

export const tripOverviewSchema = t.Object({
  bestSeasonToVisit: t.Optional(
    t.UnionEnum(possibleBestSeasons, {
      description:
        "The best season to visit the destination, for example, 'Spring', 'Summer', 'Autumn', 'Winter'",
      examples: possibleBestSeasons,
    }),
  ),

  durationOfTrip: t.Optional(
    t.String({
      description:
        "The duration of the trip to the destination, for example, '3 days', '1 week', '2 weeks'",
      examples: ["3 days", "1 week", "2 weeks"],
    }),
  ),
  difficultyLevel: t.Optional(difficultyLevelSchema),
  groupSize: t.Optional(
    maxMinRange(1, undefined, "The group size for the trip, with min and max values"),
  ),
});

export type TripOverview = Static<typeof tripOverviewSchema>;
