import { getBaseColumns, pgTable, varchar } from "@orm/core";

export const issueCategories = pgTable("issue_categories", {
	...getBaseColumns(),
	name: varchar("name", { length: 100 }).notNull().unique(),
});
