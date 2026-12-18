CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`id_token` text,
	`password` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token` text(255) NOT NULL,
	`expires_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`impersonated_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text(255) NOT NULL,
	`email_verified` integer NOT NULL,
	`image` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`role` text DEFAULT 'citizen' NOT NULL,
	`banned` integer,
	`ban_reason` text,
	`ban_expires` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE TABLE `issue_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text(64) NOT NULL,
	`name` text(100) NOT NULL,
	`short_name` text(50) NOT NULL,
	`icon_name` text(64) NOT NULL,
	`display_order` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_issue_categories_slug` ON `issue_categories` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_issue_categories_active_order` ON `issue_categories` (`is_active`,`display_order`);--> statement-breakpoint
CREATE TABLE `comment_helpful_votes` (
	`comment_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`comment_id`, `user_id`),
	FOREIGN KEY (`comment_id`) REFERENCES `issue_comments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_comment_helpful_votes_user` ON `comment_helpful_votes` (`user_id`);--> statement-breakpoint
CREATE TABLE `issue_comments` (
	`id` text PRIMARY KEY NOT NULL,
	`issue_id` text NOT NULL,
	`author_id` text NOT NULL,
	`parent_comment_id` text,
	`body` text NOT NULL,
	`is_official_notice` integer DEFAULT false NOT NULL,
	`helpful_count` integer DEFAULT 0 NOT NULL,
	`deleted_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`parent_comment_id`) REFERENCES `issue_comments`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_issue_comments_body_non_empty" CHECK(length(trim("issue_comments"."body")) > 0),
	CONSTRAINT "chk_issue_comments_helpful_non_neg" CHECK("issue_comments"."helpful_count" >= 0)
);
--> statement-breakpoint
CREATE INDEX `idx_issue_comments_issue_active` ON `issue_comments` (`issue_id`,`created_at`) WHERE "issue_comments"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_issue_comments_author` ON `issue_comments` (`author_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `issue_likes` (
	`issue_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`issue_id`, `user_id`),
	FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_issue_likes_user` ON `issue_likes` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`recipient_id` text NOT NULL,
	`actor_id` text,
	`issue_id` text,
	`issue_update_id` text,
	`notification_type` text NOT NULL,
	`title` text(160) NOT NULL,
	`body` text,
	`read_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`recipient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`issue_update_id`) REFERENCES `issue_updates`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_notifications_recipient_unread` ON `notifications` (`recipient_id`,`created_at`) WHERE "notifications"."read_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_notifications_recipient_all` ON `notifications` (`recipient_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `issue_attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`issue_id` text NOT NULL,
	`co_report_id` text,
	`issue_update_id` text,
	`uploader_id` text NOT NULL,
	`storage_key` text NOT NULL,
	`file_url` text NOT NULL,
	`original_filename` text(255) NOT NULL,
	`mime_type` text(100) NOT NULL,
	`file_size_bytes` integer NOT NULL,
	`is_primary` integer DEFAULT false NOT NULL,
	`display_order` integer DEFAULT 0 NOT NULL,
	`captured_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`co_report_id`) REFERENCES `issue_co_reporters`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`issue_update_id`) REFERENCES `issue_updates`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uploader_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "chk_issue_attachments_file_size" CHECK("issue_attachments"."file_size_bytes" > 0 AND "issue_attachments"."file_size_bytes" <= 10485760),
	CONSTRAINT "chk_issue_attachments_single_parent" CHECK(("issue_attachments"."co_report_id" IS NULL OR "issue_attachments"."issue_update_id" IS NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_issue_attachments_storage_key` ON `issue_attachments` (`storage_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_issue_attachments_one_primary` ON `issue_attachments` (`issue_id`) WHERE "issue_attachments"."is_primary" = TRUE AND "issue_attachments"."co_report_id" IS NULL AND "issue_attachments"."issue_update_id" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_issue_attachments_issue_gallery` ON `issue_attachments` (`issue_id`,`is_primary`,`display_order`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_issue_attachments_update` ON `issue_attachments` (`issue_update_id`) WHERE "issue_attachments"."issue_update_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX `idx_issue_attachments_co_report` ON `issue_attachments` (`co_report_id`) WHERE "issue_attachments"."co_report_id" IS NOT NULL;--> statement-breakpoint
CREATE TABLE `issue_co_reporters` (
	`id` text PRIMARY KEY NOT NULL,
	`issue_id` text NOT NULL,
	`user_id` text NOT NULL,
	`relation_type` text DEFAULT 'co_reporter_500m' NOT NULL,
	`pin_latitude` numeric,
	`pin_longitude` numeric,
	`distance_meters` numeric,
	`note` text(500),
	`notifications_enabled` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_issue_co_reporters_500m" CHECK("issue_co_reporters"."relation_type" <> 'co_reporter_500m' OR ("issue_co_reporters"."distance_meters" IS NOT NULL AND "issue_co_reporters"."distance_meters" >= 0 AND "issue_co_reporters"."distance_meters" <= 500))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_issue_co_reporters_issue_user` ON `issue_co_reporters` (`issue_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `idx_issue_co_reporters_user_type` ON `issue_co_reporters` (`user_id`,`relation_type`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_issue_co_reporters_issue_500m` ON `issue_co_reporters` (`issue_id`,`created_at`) WHERE "issue_co_reporters"."relation_type" = 'co_reporter_500m';--> statement-breakpoint
CREATE TABLE `issue_updates` (
	`id` text PRIMARY KEY NOT NULL,
	`issue_id` text NOT NULL,
	`author_id` text NOT NULL,
	`update_type` text NOT NULL,
	`previous_status` text,
	`proposed_status` text,
	`progress_signal` text,
	`note` text,
	`acting_department` text(160),
	`verification_status` text NOT NULL,
	`reviewed_by_id` text,
	`reviewed_at` integer,
	`rejection_reason` text,
	`municipal_note` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`reviewed_by_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "chk_issue_updates_rejection_reason" CHECK("issue_updates"."verification_status" <> 'rejected' OR "issue_updates"."rejection_reason" IS NOT NULL),
	CONSTRAINT "chk_issue_updates_reviewer" CHECK("issue_updates"."verification_status" IN ('auto_approved', 'pending') OR ("issue_updates"."reviewed_by_id" IS NOT NULL AND "issue_updates"."reviewed_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX `idx_issue_updates_timeline` ON `issue_updates` (`issue_id`,`created_at`) WHERE "issue_updates"."verification_status" IN ('auto_approved', 'approved', 'pending');--> statement-breakpoint
CREATE INDEX `idx_issue_updates_moderation_queue` ON `issue_updates` (`verification_status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_issue_updates_pending_by_issue` ON `issue_updates` (`issue_id`,`created_at`) WHERE "issue_updates"."verification_status" = 'pending';--> statement-breakpoint
CREATE INDEX `idx_issue_updates_author` ON `issue_updates` (`author_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_issue_updates_reviewer` ON `issue_updates` (`reviewed_by_id`,`reviewed_at`) WHERE "issue_updates"."reviewed_by_id" IS NOT NULL;--> statement-breakpoint
CREATE TABLE `issues` (
	`id` text PRIMARY KEY NOT NULL,
	`ticket_number` integer NOT NULL,
	`ticket_code` text(20) GENERATED ALWAYS AS ('TS-' || CAST(ticket_number AS TEXT)) STORED NOT NULL,
	`reporter_id` text NOT NULL,
	`category_id` text NOT NULL,
	`municipality_id` text NOT NULL,
	`ward_id` text,
	`title` text(160) NOT NULL,
	`description` text(1000) NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`latitude` numeric,
	`longitude` numeric,
	`location_geog` text,
	`street_address` text(255),
	`landmark` text(255),
	`co_reporters_count` integer DEFAULT 0 NOT NULL,
	`pending_requests_count` integer DEFAULT 0 NOT NULL,
	`likes_count` integer DEFAULT 0 NOT NULL,
	`comments_count` integer DEFAULT 0 NOT NULL,
	`photos_count` integer DEFAULT 0 NOT NULL,
	`published_at` integer,
	`acknowledged_at` integer,
	`in_progress_at` integer,
	`resolved_at` integer,
	`closed_at` integer,
	`search_vector` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`reporter_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`category_id`) REFERENCES `issue_categories`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`municipality_id`) REFERENCES `municipalities`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`ward_id`) REFERENCES `wards`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "chk_issues_description_len" CHECK(length("issues"."description") <= 1000),
	CONSTRAINT "chk_issues_lat" CHECK("issues"."latitude" IS NULL OR "issues"."latitude" BETWEEN -90 AND 90),
	CONSTRAINT "chk_issues_lng" CHECK("issues"."longitude" IS NULL OR "issues"."longitude" BETWEEN -180 AND 180),
	CONSTRAINT "chk_issues_counters_non_neg" CHECK("issues"."co_reporters_count" >= 0 AND "issues"."pending_requests_count" >= 0 AND "issues"."likes_count" >= 0 AND "issues"."comments_count" >= 0 AND "issues"."photos_count" >= 0),
	CONSTRAINT "chk_issues_published_metadata" CHECK("issues"."status" = 'draft' OR ("issues"."latitude" IS NOT NULL AND "issues"."longitude" IS NOT NULL AND "issues"."location_geog" IS NOT NULL AND "issues"."ward_id" IS NOT NULL AND "issues"."published_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_issues_ticket_number` ON `issues` (`ticket_number`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_issues_ticket_code` ON `issues` (`ticket_code`);--> statement-breakpoint
CREATE INDEX `idx_issues_feed_municipality_status` ON `issues` (`municipality_id`,`ward_id`,`status`,`published_at`) WHERE "issues"."status" <> 'draft';--> statement-breakpoint
CREATE INDEX `idx_issues_category_status` ON `issues` (`municipality_id`,`category_id`,`status`,`published_at`) WHERE "issues"."status" <> 'draft';--> statement-breakpoint
CREATE INDEX `idx_issues_pending_verification` ON `issues` (`municipality_id`,`pending_requests_count`,`published_at`) WHERE "issues"."pending_requests_count" > 0 AND "issues"."status" NOT IN ('draft', 'resolved', 'rejected');--> statement-breakpoint
CREATE INDEX `idx_issues_most_supported` ON `issues` (`municipality_id`,`co_reporters_count`,`likes_count`) WHERE "issues"."status" <> 'draft';--> statement-breakpoint
CREATE INDEX `idx_issues_reporter_status` ON `issues` (`reporter_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_issues_resolved_month` ON `issues` (`municipality_id`,`resolved_at`) WHERE "issues"."status" = 'resolved';--> statement-breakpoint
CREATE TABLE `municipalities` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text(80) NOT NULL,
	`name` text(150) NOT NULL,
	`short_name` text(80) NOT NULL,
	`region_name` text(120),
	`country_code` text(2) DEFAULT 'NP' NOT NULL,
	`center_latitude` numeric NOT NULL,
	`center_longitude` numeric NOT NULL,
	`boundary_geog` text,
	`total_wards` integer NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "chk_municipalities_center_lat" CHECK("municipalities"."center_latitude" BETWEEN -90 AND 90),
	CONSTRAINT "chk_municipalities_center_lng" CHECK("municipalities"."center_longitude" BETWEEN -180 AND 180),
	CONSTRAINT "chk_municipalities_total_wards" CHECK("municipalities"."total_wards" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_municipalities_slug` ON `municipalities` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_municipalities_active` ON `municipalities` (`is_active`);--> statement-breakpoint
CREATE TABLE `officer_jurisdictions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`municipality_id` text NOT NULL,
	`ward_id` text,
	`category_id` text,
	`department_label` text(160),
	`can_direct_override` integer DEFAULT true NOT NULL,
	`assigned_by_id` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`municipality_id`) REFERENCES `municipalities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`ward_id`) REFERENCES `wards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `issue_categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assigned_by_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_officer_jurisdictions_user_active` ON `officer_jurisdictions` (`user_id`,`is_active`);--> statement-breakpoint
CREATE INDEX `idx_officer_jurisdictions_scope` ON `officer_jurisdictions` (`municipality_id`,`ward_id`,`category_id`) WHERE "officer_jurisdictions"."is_active" = TRUE;--> statement-breakpoint
CREATE INDEX `idx_officer_jurisdictions_user_scope` ON `officer_jurisdictions` (`user_id`,`municipality_id`,`ward_id`,`category_id`);--> statement-breakpoint
CREATE TABLE `user_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`phone_e164` text(20),
	`official_title` text(120),
	`home_municipality_id` text,
	`home_ward_id` text,
	`theme_preference` text DEFAULT 'system' NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`last_login_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`home_municipality_id`) REFERENCES `municipalities`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`home_ward_id`) REFERENCES `wards`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_user_profiles_phone` ON `user_profiles` (`phone_e164`) WHERE "user_profiles"."phone_e164" IS NOT NULL;--> statement-breakpoint
CREATE INDEX `idx_user_profiles_home_locality` ON `user_profiles` (`home_municipality_id`,`home_ward_id`);--> statement-breakpoint
CREATE INDEX `idx_user_profiles_active` ON `user_profiles` (`is_active`);--> statement-breakpoint
CREATE TABLE `wards` (
	`id` text PRIMARY KEY NOT NULL,
	`municipality_id` text NOT NULL,
	`ward_number` integer NOT NULL,
	`neighborhood_label` text(160) NOT NULL,
	`office_desk_name` text(160),
	`center_latitude` numeric,
	`center_longitude` numeric,
	`boundary_geog` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`municipality_id`) REFERENCES `municipalities`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_wards_ward_number" CHECK("wards"."ward_number" > 0),
	CONSTRAINT "chk_wards_center_lat" CHECK("wards"."center_latitude" IS NULL OR "wards"."center_latitude" BETWEEN -90 AND 90),
	CONSTRAINT "chk_wards_center_lng" CHECK("wards"."center_longitude" IS NULL OR "wards"."center_longitude" BETWEEN -180 AND 180)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_wards_municipality_number` ON `wards` (`municipality_id`,`ward_number`);