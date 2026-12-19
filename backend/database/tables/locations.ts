import { getBaseColumns, index, pgTable, text, uuid, varchar } from "@orm/core";
import { geometry } from "@orm/geometry-types";

/** UI-only identifier for searching / sorting. */
export const municipalities = pgTable("municipalities", {
	...getBaseColumns(),
	name: varchar("name", { length: 150 }).notNull().unique(),
	location: geometry("location").notNull(),
});

export type MunicipalityDbInsert = typeof municipalities.$inferInsert;
export type MunicipalityDbSelect = typeof municipalities.$inferSelect;
export type MunicipalityDbUpdate = Partial<MunicipalityDbInsert>;

/** e.g. "Ward 1" */
export const wards = pgTable(
	"wards",
	{
		...getBaseColumns(),
		municipalityId: uuid("municipality_id")
			.notNull()
			.references(() => municipalities.id, { onDelete: "cascade" }),
		name: text("name").notNull(),
		location: geometry("location").notNull(),
	},
	(t) => [index("idx_wards_municipality").on(t.municipalityId)],
);

export type WardDbInsert = typeof wards.$inferInsert;
export type WardDbSelect = typeof wards.$inferSelect;
export type WardDbUpdate = Partial<WardDbInsert>;
