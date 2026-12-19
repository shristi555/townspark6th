import { t, type Static, type TSchema } from "elysia";

export function uuid(name: string) {
  return t.String({
    format: "uuid",
    description: `The unique identifier used for ${name}`,
    examples: ["550e8400-e29b-41d4-a716-446655440000"],
  });
}

/**
 * Use this for any date time,
 * dont ever use the t.String with format of date time at all
 *
 * @param name the name of the entity
 * @returns
 */
export function dateTime(name: string) {
  return t.Date({
    description: `The date and time for ${name}, in ISO 8601 format`,
    examples: ["2023-08-30T12:34:56Z"],
  });
}

/**
 * Utility type for making a field nullable,
 *
 * ### Features
 * - supports both null or undefined as key,
 * - Dart has no undefined, and types everything null, this language difference is also handled
 *
 * Use it in place of t.Optional, to ensure nullable fields are handled properly in Elysia,
 *
 * @param schema the schema
 * @returns
 */
export function optional<T extends TSchema>(schema: T) {
  return t.Optional(
    t.Nullable(schema, {
      default: null,
      description: "Nullable field,  supports both undefined and null, ",
    }),
  );
}

export const tstzRangeSchema = t.Object(
  {
    start: dateTime("start of the range"),
    end: dateTime("end of the range"),
  },
  {
    $id: "TstzRange",
    title: "TstzRange",
    description: "A range of time with start and end, both in ISO 8601 format",
  },
);

export type TstzRange = Static<typeof tstzRangeSchema>;
