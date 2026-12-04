import { type Static, t } from "elysia";
import { fileSelect } from "./utility_types";

/**
 * The schema to be used for author information in posts or ui
 * Does not include any sensitive info
 * just publicy exposable items are there
 */
export const authorSchema = t.Object({
  id: t.String({
    description: "The id of the author",
  }),
  name: t.String({
    description: "The name of the author",
    examples: ["John Doe", "Jane Smith"],
  }),
  image: t.Nullable(fileSelect("For the user profile picture")),
});
export type Author = Static<typeof authorSchema>;
