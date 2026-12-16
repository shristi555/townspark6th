import { customType, timestamp } from "drizzle-orm/pg-core";

export const timeStampColumns = {
	createdAt: timestamp("created_at", { precision: 6, withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { precision: 6, withTimezone: true })
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull(),
} as const;

export const tsvector = customType<{ data: string }>({
	dataType() {
		return "tsvector";
	},
});
