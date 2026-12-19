
import { getBaseColumns, pgTable, varchar } from "@orm/core";

export const issueCategories = pgTable(
	"issue_categories",
	{
		name: varchar("name", { length: 100 }).notNull(),
		...getBaseColumns(),
	},
	(table) => [
		// uniqueIndex("uq_issue_categories_slug").on(table.slug)
	],
);
