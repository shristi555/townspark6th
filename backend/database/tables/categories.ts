import { getBaseColumns, pgTable, varchar } from "@orm/core";

export const issueCategories = pgTable("issue_categories", {
	...getBaseColumns(),
	name: varchar("name", { length: 100 }).notNull().unique(),
});

export type IssueCategoryDbInsert = typeof issueCategories.$inferInsert;
export type IssueCategoryDbSelect = typeof issueCategories.$inferSelect;
export type IssueCategoryDbUpdate = Partial<IssueCategoryDbInsert>;

export const tt = pgTable("tt", {
	...getBaseColumns(),
});
