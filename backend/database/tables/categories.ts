import { boolean, index, pgTable, smallint, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

import { timeStampColumns } from "./utils";

export const issueCategories = pgTable(
	"issue_categories",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		slug: varchar("slug", { length: 64 }).notNull(),
		name: varchar("name", { length: 100 }).notNull(),
		shortName: varchar("short_name", { length: 50 }).notNull(),
		iconName: varchar("icon_name", { length: 64 }).notNull(),
		displayOrder: smallint("display_order").notNull().default(0),
		isActive: boolean("is_active").notNull().default(true),
		...timeStampColumns,
	},
	(table) => [
		uniqueIndex("uq_issue_categories_slug").on(table.slug),
		index("idx_issue_categories_active_order").on(table.isActive, table.displayOrder),
	],
);
