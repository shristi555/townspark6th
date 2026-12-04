import { type Static, t } from "elysia";

import { timestampSelectColumns } from "./base_models";
import {
  adminProvidedEntitySchema,
  likeableEntityInsertSchema,
  likeableEntitySelectSchema,
  paginationProperties,
  searchableEntityInsertSchema,
  searchableEntityUpdateSchema,
  tripInsertSchema,
  tripSelectSchema,
  tripUpdateSchema,
} from "./utility_types";

export const destinationInsertSchema = t.Object({
	...tripInsertSchema.properties,
	...searchableEntityInsertSchema.properties,
	...adminProvidedEntitySchema.properties,
});

export type DestinationInsert = Static<typeof destinationInsertSchema>;

export const destinationUpdateSchema = t.Object({
	...tripUpdateSchema.properties,
	...searchableEntityUpdateSchema.properties,

	...likeableEntityInsertSchema.properties,
	...adminProvidedEntitySchema.properties,
});
export type DestinationUpdate = Static<typeof destinationUpdateSchema>;

export const destinationSchema = t.Object({
	...tripSelectSchema.properties,

	...timestampSelectColumns,
	...likeableEntitySelectSchema.properties,
	...adminProvidedEntitySchema.properties,
});

export type Destination = Static<typeof destinationSchema>;

export const destinationArraySchema = t.Object({
	data: t.Array(destinationSchema),
	...paginationProperties,
});

export type DestinationArray = Static<typeof destinationArraySchema>;
