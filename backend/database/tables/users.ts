import { sql } from "drizzle-orm";
import {
	boolean,
	index,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { issueCategories } from "./categories";
import { themePreferenceEnum } from "./enums";
import { municipalities, wards } from "./locations";
import { timeStampColumns } from "./utils";

export const userProfiles = pgTable(
	"user_profiles",
	{
		userId: text("user_id")
			.primaryKey()
			.references(() => user.id, { onDelete: "cascade" }),
		phoneE164: varchar("phone_e164", { length: 20 }),
		officialTitle: varchar("official_title", { length: 120 }),
		homeMunicipalityId: uuid("home_municipality_id").references(() => municipalities.id, {
			onDelete: "set null",
		}),
		homeWardId: uuid("home_ward_id").references(() => wards.id, { onDelete: "set null" }),
		themePreference: themePreferenceEnum("theme_preference").notNull().default("system"),
		isActive: boolean("is_active").notNull().default(true),
		lastLoginAt: timestamp("last_login_at", { precision: 6, withTimezone: true }),
		...timeStampColumns,
	},
	(table) => [
		uniqueIndex("uq_user_profiles_phone")
			.on(table.phoneE164)
			.where(sql`${table.phoneE164} IS NOT NULL`),
		index("idx_user_profiles_home_locality").on(table.homeMunicipalityId, table.homeWardId),
		index("idx_user_profiles_active").on(table.isActive),
	],
);

export const officerJurisdictions = pgTable(
	"officer_jurisdictions",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		municipalityId: uuid("municipality_id")
			.notNull()
			.references(() => municipalities.id, { onDelete: "cascade" }),
		wardId: uuid("ward_id").references(() => wards.id, { onDelete: "cascade" }),
		categoryId: uuid("category_id").references(() => issueCategories.id, {
			onDelete: "cascade",
		}),
		departmentLabel: varchar("department_label", { length: 160 }),
		canDirectOverride: boolean("can_direct_override").notNull().default(true),
		assignedById: text("assigned_by_id").references(() => user.id, { onDelete: "set null" }),
		isActive: boolean("is_active").notNull().default(true),
		...timeStampColumns,
	},
	(table) => [
		index("idx_officer_jurisdictions_user_active").on(table.userId, table.isActive),
		index("idx_officer_jurisdictions_scope")
			.on(table.municipalityId, table.wardId, table.categoryId)
			.where(sql`${table.isActive} = TRUE`),
		uniqueIndex("uq_officer_jurisdictions_scope").on(
			table.userId,
			table.municipalityId,
			sql`COALESCE(${table.wardId}, '00000000-0000-0000-0000-000000000000'::uuid)`,
			sql`COALESCE(${table.categoryId}, '00000000-0000-0000-0000-000000000000'::uuid)`,
		),
	],
);
