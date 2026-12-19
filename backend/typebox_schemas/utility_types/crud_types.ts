import { t, type Static } from "elysia";

import { uuid } from "./utility_models";

export const baseInsertSchemaProperties = {
	id: t.Never(),
	createdAt: t.Never(),
	updatedAt: t.Never(),
};
export type BaseInsertFields = Static<
	ReturnType<typeof t.Object<typeof baseInsertSchemaProperties>>
>;

export const baseSelectSchemaProperties = {
	id: uuid("this item"),
	createdAt: t.Date({
		description: "The time when this item was created",
	}),
	updatedAt: t.Date({
		description: "the time when this item was updated",
	}),
};

export type BaseSelectFields = Static<
	ReturnType<typeof t.Object<typeof baseSelectSchemaProperties>>
>;
