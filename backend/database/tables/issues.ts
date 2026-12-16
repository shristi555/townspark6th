import { type SQL, sql } from "drizzle-orm";
import {
	bigint,
	boolean,
	check,
	geometry,
	index,
	integer,
	numeric,
	pgTable,
	smallint,
	text,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { issueCategories } from "./categories";
import {
	coReportTypeEnum,
	issueStatusEnum,
	progressSignalEnum,
	rejectionReasonEnum,
	updateTypeEnum,
	verificationStatusEnum,
} from "./enums";
import { municipalities, wards } from "./locations";
import { timeStampColumns, tsvector } from "./utils";

export const issues = pgTable(
	"issues",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		ticketNumber: bigint("ticket_number", { mode: "number" })
			.generatedAlwaysAsIdentity()
			.notNull(),
		ticketCode: varchar("ticket_code", { length: 20 }).generatedAlwaysAs(
			(): SQL => sql`'TS-' || ticket_number::text`,
		),
		reporterId: text("reporter_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		categoryId: uuid("category_id")
			.notNull()
			.references(() => issueCategories.id, { onDelete: "restrict" }),
		municipalityId: uuid("municipality_id")
			.notNull()
			.references(() => municipalities.id, { onDelete: "restrict" }),
		wardId: uuid("ward_id").references(() => wards.id, { onDelete: "restrict" }),
		title: varchar("title", { length: 160 }).notNull(),
		description: varchar("description", { length: 1000 }).notNull(),
		status: issueStatusEnum("status").notNull().default("pending"),
		latitude: numeric("latitude", { precision: 9, scale: 6 }),
		longitude: numeric("longitude", { precision: 9, scale: 6 }),
		locationGeog: geometry("location_geog", { type: "point", mode: "xy", srid: 4326 }),
		streetAddress: varchar("street_address", { length: 255 }),
		landmark: varchar("landmark", { length: 255 }),
		coReportersCount: integer("co_reporters_count").notNull().default(0),
		pendingRequestsCount: integer("pending_requests_count").notNull().default(0),
		likesCount: integer("likes_count").notNull().default(0),
		commentsCount: integer("comments_count").notNull().default(0),
		photosCount: smallint("photos_count").notNull().default(0),
		publishedAt: timestamp("published_at", { precision: 6, withTimezone: true }),
		acknowledgedAt: timestamp("acknowledged_at", { precision: 6, withTimezone: true }),
		inProgressAt: timestamp("in_progress_at", { precision: 6, withTimezone: true }),
		resolvedAt: timestamp("resolved_at", { precision: 6, withTimezone: true }),
		closedAt: timestamp("closed_at", { precision: 6, withTimezone: true }),
		searchVector: tsvector("search_vector"),
		...timeStampColumns,
	},
	(table) => [
		uniqueIndex("uq_issues_ticket_number").on(table.ticketNumber),
		uniqueIndex("uq_issues_ticket_code").on(table.ticketCode),
		index("idx_issues_location_gist")
			.using("gist", table.locationGeog)
			.where(sql`${table.status} NOT IN ('draft', 'rejected')`),
		index("idx_issues_active_duplicate_lookup")
			.using("gist", table.locationGeog)
			.where(sql`${table.status} IN ('pending', 'acknowledged', 'in_progress')`),
		index("idx_issues_feed_municipality_status")
			.on(table.municipalityId, table.wardId, table.status, sql`${table.publishedAt} DESC`)
			.where(sql`${table.status} <> 'draft'`),
		index("idx_issues_category_status")
			.on(
				table.municipalityId,
				table.categoryId,
				table.status,
				sql`${table.publishedAt} DESC`,
			)
			.where(sql`${table.status} <> 'draft'`),
		index("idx_issues_pending_verification")
			.on(
				table.municipalityId,
				sql`${table.pendingRequestsCount} DESC`,
				sql`${table.publishedAt} DESC`,
			)
			.where(
				sql`${table.pendingRequestsCount} > 0 AND ${table.status} NOT IN ('draft', 'resolved', 'rejected')`,
			),
		index("idx_issues_most_supported")
			.on(
				table.municipalityId,
				sql`${table.coReportersCount} DESC`,
				sql`${table.likesCount} DESC`,
			)
			.where(sql`${table.status} <> 'draft'`),
		index("idx_issues_reporter_status").on(
			table.reporterId,
			table.status,
			sql`${table.createdAt} DESC`,
		),
		index("idx_issues_resolved_month")
			.on(table.municipalityId, sql`${table.resolvedAt} DESC`)
			.where(sql`${table.status} = 'resolved'`),
		index("idx_issues_search_gin").using("gin", table.searchVector),
		check("chk_issues_description_len", sql`char_length(${table.description}) <= 1000`),
		check(
			"chk_issues_lat",
			sql`${table.latitude} IS NULL OR ${table.latitude} BETWEEN -90 AND 90`,
		),
		check(
			"chk_issues_lng",
			sql`${table.longitude} IS NULL OR ${table.longitude} BETWEEN -180 AND 180`,
		),
		check(
			"chk_issues_counters_non_neg",
			sql`${table.coReportersCount} >= 0 AND ${table.pendingRequestsCount} >= 0 AND ${table.likesCount} >= 0 AND ${table.commentsCount} >= 0 AND ${table.photosCount} >= 0`,
		),
		check(
			"chk_issues_published_metadata",
			sql`${table.status} = 'draft' OR (${table.latitude} IS NOT NULL AND ${table.longitude} IS NOT NULL AND ${table.locationGeog} IS NOT NULL AND ${table.wardId} IS NOT NULL AND ${table.publishedAt} IS NOT NULL)`,
		),
	],
);

export const issueCoReporters = pgTable(
	"issue_co_reporters",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		issueId: uuid("issue_id")
			.notNull()
			.references(() => issues.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		relationType: coReportTypeEnum("relation_type").notNull().default("co_reporter_500m"),
		pinLatitude: numeric("pin_latitude", { precision: 9, scale: 6 }),
		pinLongitude: numeric("pin_longitude", { precision: 9, scale: 6 }),
		distanceMeters: numeric("distance_meters", { precision: 6, scale: 2 }),
		note: varchar("note", { length: 500 }),
		notificationsEnabled: boolean("notifications_enabled").notNull().default(true),
		createdAt: timestamp("created_at", { precision: 6, withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		uniqueIndex("uq_issue_co_reporters_issue_user").on(table.issueId, table.userId),
		index("idx_issue_co_reporters_user_type").on(
			table.userId,
			table.relationType,
			sql`${table.createdAt} DESC`,
		),
		index("idx_issue_co_reporters_issue_500m")
			.on(table.issueId, sql`${table.createdAt} DESC`)
			.where(sql`${table.relationType} = 'co_reporter_500m'`),
		check(
			"chk_issue_co_reporters_500m",
			sql`${table.relationType} <> 'co_reporter_500m' OR (${table.distanceMeters} IS NOT NULL AND ${table.distanceMeters} >= 0 AND ${table.distanceMeters} <= 500)`,
		),
	],
);

export const issueUpdates = pgTable(
	"issue_updates",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		issueId: uuid("issue_id")
			.notNull()
			.references(() => issues.id, { onDelete: "cascade" }),
		authorId: text("author_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		updateType: updateTypeEnum("update_type").notNull(),
		previousStatus: issueStatusEnum("previous_status"),
		proposedStatus: issueStatusEnum("proposed_status"),
		progressSignal: progressSignalEnum("progress_signal"),
		note: text("note"),
		actingDepartment: varchar("acting_department", { length: 160 }),
		verificationStatus: verificationStatusEnum("verification_status").notNull(),
		reviewedById: text("reviewed_by_id").references(() => user.id, { onDelete: "set null" }),
		reviewedAt: timestamp("reviewed_at", { precision: 6, withTimezone: true }),
		rejectionReason: rejectionReasonEnum("rejection_reason"),
		municipalNote: text("municipal_note"),
		...timeStampColumns,
	},
	(table) => [
		index("idx_issue_updates_timeline")
			.on(table.issueId, sql`${table.createdAt} ASC`)
			.where(sql`${table.verificationStatus} IN ('auto_approved', 'approved', 'pending')`),
		index("idx_issue_updates_moderation_queue").on(
			table.verificationStatus,
			sql`${table.createdAt} DESC`,
		),
		index("idx_issue_updates_pending_by_issue")
			.on(table.issueId, sql`${table.createdAt} DESC`)
			.where(sql`${table.verificationStatus} = 'pending'`),
		index("idx_issue_updates_author").on(table.authorId, sql`${table.createdAt} DESC`),
		index("idx_issue_updates_reviewer")
			.on(table.reviewedById, sql`${table.reviewedAt} DESC`)
			.where(sql`${table.reviewedById} IS NOT NULL`),
		check(
			"chk_issue_updates_rejection_reason",
			sql`${table.verificationStatus} <> 'rejected' OR ${table.rejectionReason} IS NOT NULL`,
		),
		check(
			"chk_issue_updates_reviewer",
			sql`${table.verificationStatus} IN ('auto_approved', 'pending') OR (${table.reviewedById} IS NOT NULL AND ${table.reviewedAt} IS NOT NULL)`,
		),
	],
);

export const issueAttachments = pgTable(
	"issue_attachments",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		issueId: uuid("issue_id")
			.notNull()
			.references(() => issues.id, { onDelete: "cascade" }),
		coReportId: uuid("co_report_id").references(() => issueCoReporters.id, {
			onDelete: "set null",
		}),
		issueUpdateId: uuid("issue_update_id").references(() => issueUpdates.id, {
			onDelete: "cascade",
		}),
		uploaderId: text("uploader_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		storageKey: text("storage_key").notNull(),
		fileUrl: text("file_url").notNull(),
		originalFilename: varchar("original_filename", { length: 255 }).notNull(),
		mimeType: varchar("mime_type", { length: 100 }).notNull(),
		fileSizeBytes: integer("file_size_bytes").notNull(),
		isPrimary: boolean("is_primary").notNull().default(false),
		displayOrder: smallint("display_order").notNull().default(0),
		capturedAt: timestamp("captured_at", { precision: 6, withTimezone: true }),
		createdAt: timestamp("created_at", { precision: 6, withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		uniqueIndex("uq_issue_attachments_storage_key").on(table.storageKey),
		uniqueIndex("uq_issue_attachments_one_primary")
			.on(table.issueId)
			.where(
				sql`${table.isPrimary} = TRUE AND ${table.coReportId} IS NULL AND ${table.issueUpdateId} IS NULL`,
			),
		index("idx_issue_attachments_issue_gallery").on(
			table.issueId,
			sql`${table.isPrimary} DESC`,
			sql`${table.displayOrder} ASC`,
			sql`${table.createdAt} ASC`,
		),
		index("idx_issue_attachments_update")
			.on(table.issueUpdateId)
			.where(sql`${table.issueUpdateId} IS NOT NULL`),
		index("idx_issue_attachments_co_report")
			.on(table.coReportId)
			.where(sql`${table.coReportId} IS NOT NULL`),
		check(
			"chk_issue_attachments_file_size",
			sql`${table.fileSizeBytes} > 0 AND ${table.fileSizeBytes} <= 10485760`,
		),
		check(
			"chk_issue_attachments_single_parent",
			sql`num_nonnulls(${table.coReportId}, ${table.issueUpdateId}) <= 1`,
		),
	],
);
