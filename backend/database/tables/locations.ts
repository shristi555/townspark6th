import { sql } from "drizzle-orm";
import {
	boolean,
	char,
	check,
	geometry,
	index,
	numeric,
	pgTable,
	smallint,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

import { timeStampColumns } from "./utils";

export const municipalities = pgTable(
	"municipalities",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		slug: varchar("slug", { length: 80 }).notNull(),
		name: varchar("name", { length: 150 }).notNull(),
		shortName: varchar("short_name", { length: 80 }).notNull(),
		regionName: varchar("region_name", { length: 120 }),
		countryCode: char("country_code", { length: 2 }).notNull().default("NP"),
		centerLatitude: numeric("center_latitude", { precision: 9, scale: 6 }).notNull(),
		centerLongitude: numeric("center_longitude", { precision: 9, scale: 6 }).notNull(),
		boundaryGeog: geometry("boundary_geog", { type: "multipolygon", srid: 4326 }),
		totalWards: smallint("total_wards").notNull(),
		isActive: boolean("is_active").notNull().default(true),
		...timeStampColumns,
	},
	(table) => [
		uniqueIndex("uq_municipalities_slug").on(table.slug),
		index("idx_municipalities_active").on(table.isActive),
		index("idx_municipalities_boundary_gist").using("gist", table.boundaryGeog),
		check("chk_municipalities_center_lat", sql`${table.centerLatitude} BETWEEN -90 AND 90`),
		check("chk_municipalities_center_lng", sql`${table.centerLongitude} BETWEEN -180 AND 180`),
		check("chk_municipalities_total_wards", sql`${table.totalWards} > 0`),
	],
);

export const wards = pgTable(
	"wards",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		municipalityId: uuid("municipality_id")
			.notNull()
			.references(() => municipalities.id, { onDelete: "cascade" }),
		wardNumber: smallint("ward_number").notNull(),
		neighborhoodLabel: varchar("neighborhood_label", { length: 160 }).notNull(),
		officeDeskName: varchar("office_desk_name", { length: 160 }),
		centerLatitude: numeric("center_latitude", { precision: 9, scale: 6 }),
		centerLongitude: numeric("center_longitude", { precision: 9, scale: 6 }),
		boundaryGeog: geometry("boundary_geog", { type: "multipolygon", srid: 4326 }),
		isActive: boolean("is_active").notNull().default(true),
		...timeStampColumns,
	},
	(table) => [
		uniqueIndex("uq_wards_municipality_number").on(table.municipalityId, table.wardNumber),
		index("idx_wards_boundary_gist").using("gist", table.boundaryGeog),
		check("chk_wards_ward_number", sql`${table.wardNumber} > 0`),
		check(
			"chk_wards_center_lat",
			sql`${table.centerLatitude} IS NULL OR ${table.centerLatitude} BETWEEN -90 AND 90`,
		),
		check(
			"chk_wards_center_lng",
			sql`${table.centerLongitude} IS NULL OR ${table.centerLongitude} BETWEEN -180 AND 180`,
		),
	],
);
