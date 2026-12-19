import { timeStampColumns, tsvector, uuid } from "@orm/core";

export { timeStampColumns, tsvector };

/**
 * The helper method to reduce the number of code,
 *
 * ### WHy use method ?
 * - Drizzle attaches metadata in the columns object
 * - so if, we use as const or top level object it is evaluated once and same idx, and constraints is attached to all columns
 * - the issue in that is, that same spread in multiple table it will error epsecially in unique constraints in some dialects
 *
 * ## The solution
 * - always and always use method for the columns that you want to add in multiple tables
 *
 * @returns the base column that every db tables has
 */
export function getBaseColumns() {
	return {
		...timeStampColumns,

		id: uuid("id").primaryKey().defaultRandom(),
	};
}
