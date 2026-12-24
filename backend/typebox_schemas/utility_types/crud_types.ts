import { t } from "elysia";

import type { Infer } from ".";
import { booleanIndicator } from "./boolean_model_utils";
import { uuid } from "./utility_models";

export const baseInsertSchemaProperties = {
	// id: t.Null(),
	// createdAt: t.Null(),
	// updatedAt: t.Null(),
};
export type BaseInsertFields = Infer<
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

export type BaseSelectFields = Infer<
	ReturnType<typeof t.Object<typeof baseSelectSchemaProperties>>
>;

export const deleteResponseSchema = t.Object({
	success: booleanIndicator("weather the item was deleted successfully"),
	message: t.String(),
});

export type DeleteResponse = Infer<typeof deleteResponseSchema>;
