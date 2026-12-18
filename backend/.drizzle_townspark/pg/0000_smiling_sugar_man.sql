CREATE EXTENSION IF NOT EXISTS postgis;--> statement-breakpoint
CREATE TYPE "public"."co_report_type" AS ENUM('co_reporter_500m', 'follower');--> statement-breakpoint
CREATE TYPE "public"."issue_status" AS ENUM('draft', 'pending', 'acknowledged', 'in_progress', 'resolved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('issue_acknowledged', 'issue_status_changed', 'co_reporter_joined', 'update_request_submitted', 'update_request_approved', 'update_request_rejected', 'official_comment_posted');--> statement-breakpoint
CREATE TYPE "public"."oauth_provider" AS ENUM('google');--> statement-breakpoint
CREATE TYPE "public"."progress_signal" AS ENUM('still_active_worsened', 'work_underway', 'appears_resolved', 'ongoing_repair', 'mark_resolved', 'escalation');--> statement-breakpoint
CREATE TYPE "public"."rejection_reason" AS ENUM('insufficient_photo_proof', 'issue_still_visible', 'wrong_location', 'duplicate_request', 'other');--> statement-breakpoint
CREATE TYPE "public"."theme_preference" AS ENUM('light', 'dark', 'system');--> statement-breakpoint
CREATE TYPE "public"."update_type" AS ENUM('initial_report', 'reporter_progress', 'community_request', 'officer_override');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('citizen', 'social_worker', 'municipal_officer', 'admin');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('auto_approved', 'pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"access_token_expires_at" timestamp (6) with time zone,
	"refresh_token_expires_at" timestamp (6) with time zone,
	"scope" text,
	"id_token" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token" varchar(255) NOT NULL,
	"expires_at" timestamp (6) with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"impersonated_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" varchar(255) NOT NULL,
	"email_verified" boolean NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"role" text DEFAULT 'citizen' NOT NULL,
	"banned" boolean,
	"ban_reason" text,
	"ban_expires" timestamp (6) with time zone,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp (6) with time zone NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issue_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(64) NOT NULL,
	"name" varchar(100) NOT NULL,
	"short_name" varchar(50) NOT NULL,
	"icon_name" varchar(64) NOT NULL,
	"display_order" smallint DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comment_helpful_votes" (
	"comment_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comment_helpful_votes_comment_id_user_id_pk" PRIMARY KEY("comment_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "issue_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"issue_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"parent_comment_id" uuid,
	"body" text NOT NULL,
	"is_official_notice" boolean DEFAULT false NOT NULL,
	"helpful_count" integer DEFAULT 0 NOT NULL,
	"deleted_at" timestamp (6) with time zone,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chk_issue_comments_body_non_empty" CHECK (length(trim("issue_comments"."body")) > 0),
	CONSTRAINT "chk_issue_comments_helpful_non_neg" CHECK ("issue_comments"."helpful_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "issue_likes" (
	"issue_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "issue_likes_issue_id_user_id_pk" PRIMARY KEY("issue_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipient_id" text NOT NULL,
	"actor_id" text,
	"issue_id" uuid,
	"issue_update_id" uuid,
	"notification_type" "notification_type" NOT NULL,
	"title" varchar(160) NOT NULL,
	"body" text,
	"read_at" timestamp (6) with time zone,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issue_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"issue_id" uuid NOT NULL,
	"co_report_id" uuid,
	"issue_update_id" uuid,
	"uploader_id" text NOT NULL,
	"storage_key" text NOT NULL,
	"file_url" text NOT NULL,
	"original_filename" varchar(255) NOT NULL,
	"mime_type" varchar(100) NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"display_order" smallint DEFAULT 0 NOT NULL,
	"captured_at" timestamp (6) with time zone,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_issue_attachments_file_size" CHECK ("issue_attachments"."file_size_bytes" > 0 AND "issue_attachments"."file_size_bytes" <= 10485760),
	CONSTRAINT "chk_issue_attachments_single_parent" CHECK (("issue_attachments"."co_report_id" IS NULL OR "issue_attachments"."issue_update_id" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "issue_co_reporters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"issue_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"relation_type" "co_report_type" DEFAULT 'co_reporter_500m' NOT NULL,
	"pin_latitude" numeric(9, 6),
	"pin_longitude" numeric(9, 6),
	"distance_meters" numeric(6, 2),
	"note" varchar(500),
	"notifications_enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp (6) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_issue_co_reporters_500m" CHECK ("issue_co_reporters"."relation_type" <> 'co_reporter_500m' OR ("issue_co_reporters"."distance_meters" IS NOT NULL AND "issue_co_reporters"."distance_meters" >= 0 AND "issue_co_reporters"."distance_meters" <= 500))
);
--> statement-breakpoint
CREATE TABLE "issue_updates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"issue_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"update_type" "update_type" NOT NULL,
	"previous_status" "issue_status",
	"proposed_status" "issue_status",
	"progress_signal" "progress_signal",
	"note" text,
	"acting_department" varchar(160),
	"verification_status" "verification_status" NOT NULL,
	"reviewed_by_id" text,
	"reviewed_at" timestamp (6) with time zone,
	"rejection_reason" "rejection_reason",
	"municipal_note" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chk_issue_updates_rejection_reason" CHECK ("issue_updates"."verification_status" <> 'rejected' OR "issue_updates"."rejection_reason" IS NOT NULL),
	CONSTRAINT "chk_issue_updates_reviewer" CHECK ("issue_updates"."verification_status" IN ('auto_approved', 'pending') OR ("issue_updates"."reviewed_by_id" IS NOT NULL AND "issue_updates"."reviewed_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "issues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ticket_number" bigint GENERATED BY DEFAULT AS IDENTITY (sequence name "issues_ticket_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1001 CACHE 1),
	"ticket_code" varchar(20) GENERATED ALWAYS AS ('TS-' || CAST(ticket_number AS TEXT)) STORED NOT NULL,
	"reporter_id" text NOT NULL,
	"category_id" uuid NOT NULL,
	"municipality_id" uuid NOT NULL,
	"ward_id" uuid,
	"title" varchar(160) NOT NULL,
	"description" varchar(1000) NOT NULL,
	"status" "issue_status" DEFAULT 'pending' NOT NULL,
	"latitude" numeric(9, 6),
	"longitude" numeric(9, 6),
	"location_geog" geometry(point),
	"street_address" varchar(255),
	"landmark" varchar(255),
	"co_reporters_count" integer DEFAULT 0 NOT NULL,
	"pending_requests_count" integer DEFAULT 0 NOT NULL,
	"likes_count" integer DEFAULT 0 NOT NULL,
	"comments_count" integer DEFAULT 0 NOT NULL,
	"photos_count" smallint DEFAULT 0 NOT NULL,
	"published_at" timestamp (6) with time zone,
	"acknowledged_at" timestamp (6) with time zone,
	"in_progress_at" timestamp (6) with time zone,
	"resolved_at" timestamp (6) with time zone,
	"closed_at" timestamp (6) with time zone,
	"search_vector" "tsvector",
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chk_issues_description_len" CHECK (length("issues"."description") <= 1000),
	CONSTRAINT "chk_issues_lat" CHECK ("issues"."latitude" IS NULL OR "issues"."latitude" BETWEEN -90 AND 90),
	CONSTRAINT "chk_issues_lng" CHECK ("issues"."longitude" IS NULL OR "issues"."longitude" BETWEEN -180 AND 180),
	CONSTRAINT "chk_issues_counters_non_neg" CHECK ("issues"."co_reporters_count" >= 0 AND "issues"."pending_requests_count" >= 0 AND "issues"."likes_count" >= 0 AND "issues"."comments_count" >= 0 AND "issues"."photos_count" >= 0),
	CONSTRAINT "chk_issues_published_metadata" CHECK ("issues"."status" = 'draft' OR ("issues"."latitude" IS NOT NULL AND "issues"."longitude" IS NOT NULL AND "issues"."location_geog" IS NOT NULL AND "issues"."ward_id" IS NOT NULL AND "issues"."published_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "municipalities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(80) NOT NULL,
	"name" varchar(150) NOT NULL,
	"short_name" varchar(80) NOT NULL,
	"region_name" varchar(120),
	"country_code" char(2) DEFAULT 'NP' NOT NULL,
	"center_latitude" numeric(9, 6) NOT NULL,
	"center_longitude" numeric(9, 6) NOT NULL,
	"boundary_geog" geometry(MultiPolygon, 4326),
	"total_wards" smallint NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chk_municipalities_center_lat" CHECK ("municipalities"."center_latitude" BETWEEN -90 AND 90),
	CONSTRAINT "chk_municipalities_center_lng" CHECK ("municipalities"."center_longitude" BETWEEN -180 AND 180),
	CONSTRAINT "chk_municipalities_total_wards" CHECK ("municipalities"."total_wards" > 0)
);
--> statement-breakpoint
CREATE TABLE "officer_jurisdictions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"municipality_id" uuid NOT NULL,
	"ward_id" uuid,
	"category_id" uuid,
	"department_label" varchar(160),
	"can_direct_override" boolean DEFAULT true NOT NULL,
	"assigned_by_id" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"phone_e164" varchar(20),
	"official_title" varchar(120),
	"home_municipality_id" uuid,
	"home_ward_id" uuid,
	"theme_preference" "theme_preference" DEFAULT 'system' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp (6) with time zone,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"municipality_id" uuid NOT NULL,
	"ward_number" smallint NOT NULL,
	"neighborhood_label" varchar(160) NOT NULL,
	"office_desk_name" varchar(160),
	"center_latitude" numeric(9, 6),
	"center_longitude" numeric(9, 6),
	"boundary_geog" geometry(MultiPolygon, 4326),
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chk_wards_ward_number" CHECK ("wards"."ward_number" > 0),
	CONSTRAINT "chk_wards_center_lat" CHECK ("wards"."center_latitude" IS NULL OR "wards"."center_latitude" BETWEEN -90 AND 90),
	CONSTRAINT "chk_wards_center_lng" CHECK ("wards"."center_longitude" IS NULL OR "wards"."center_longitude" BETWEEN -180 AND 180)
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_helpful_votes" ADD CONSTRAINT "comment_helpful_votes_comment_id_issue_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."issue_comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_helpful_votes" ADD CONSTRAINT "comment_helpful_votes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_comments" ADD CONSTRAINT "issue_comments_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_comments" ADD CONSTRAINT "issue_comments_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_comments" ADD CONSTRAINT "issue_comments_parent_comment_id_issue_comments_id_fk" FOREIGN KEY ("parent_comment_id") REFERENCES "public"."issue_comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_likes" ADD CONSTRAINT "issue_likes_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_likes" ADD CONSTRAINT "issue_likes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_user_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_issue_update_id_issue_updates_id_fk" FOREIGN KEY ("issue_update_id") REFERENCES "public"."issue_updates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_attachments" ADD CONSTRAINT "issue_attachments_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_attachments" ADD CONSTRAINT "issue_attachments_co_report_id_issue_co_reporters_id_fk" FOREIGN KEY ("co_report_id") REFERENCES "public"."issue_co_reporters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_attachments" ADD CONSTRAINT "issue_attachments_issue_update_id_issue_updates_id_fk" FOREIGN KEY ("issue_update_id") REFERENCES "public"."issue_updates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_attachments" ADD CONSTRAINT "issue_attachments_uploader_id_user_id_fk" FOREIGN KEY ("uploader_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_co_reporters" ADD CONSTRAINT "issue_co_reporters_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_co_reporters" ADD CONSTRAINT "issue_co_reporters_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_updates" ADD CONSTRAINT "issue_updates_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_updates" ADD CONSTRAINT "issue_updates_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_updates" ADD CONSTRAINT "issue_updates_reviewed_by_id_user_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_reporter_id_user_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_category_id_issue_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."issue_categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_municipality_id_municipalities_id_fk" FOREIGN KEY ("municipality_id") REFERENCES "public"."municipalities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_ward_id_wards_id_fk" FOREIGN KEY ("ward_id") REFERENCES "public"."wards"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_jurisdictions" ADD CONSTRAINT "officer_jurisdictions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_jurisdictions" ADD CONSTRAINT "officer_jurisdictions_municipality_id_municipalities_id_fk" FOREIGN KEY ("municipality_id") REFERENCES "public"."municipalities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_jurisdictions" ADD CONSTRAINT "officer_jurisdictions_ward_id_wards_id_fk" FOREIGN KEY ("ward_id") REFERENCES "public"."wards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_jurisdictions" ADD CONSTRAINT "officer_jurisdictions_category_id_issue_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."issue_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "officer_jurisdictions" ADD CONSTRAINT "officer_jurisdictions_assigned_by_id_user_id_fk" FOREIGN KEY ("assigned_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_home_municipality_id_municipalities_id_fk" FOREIGN KEY ("home_municipality_id") REFERENCES "public"."municipalities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_home_ward_id_wards_id_fk" FOREIGN KEY ("home_ward_id") REFERENCES "public"."wards"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wards" ADD CONSTRAINT "wards_municipality_id_municipalities_id_fk" FOREIGN KEY ("municipality_id") REFERENCES "public"."municipalities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_issue_categories_slug" ON "issue_categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "idx_issue_categories_active_order" ON "issue_categories" USING btree ("is_active","display_order");--> statement-breakpoint
CREATE INDEX "idx_comment_helpful_votes_user" ON "comment_helpful_votes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_issue_comments_issue_active" ON "issue_comments" USING btree ("issue_id","created_at") WHERE "issue_comments"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_issue_comments_author" ON "issue_comments" USING btree ("author_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_issue_likes_user" ON "issue_likes" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_notifications_recipient_unread" ON "notifications" USING btree ("recipient_id","created_at") WHERE "notifications"."read_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_notifications_recipient_all" ON "notifications" USING btree ("recipient_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_issue_attachments_storage_key" ON "issue_attachments" USING btree ("storage_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_issue_attachments_one_primary" ON "issue_attachments" USING btree ("issue_id") WHERE "issue_attachments"."is_primary" = TRUE AND "issue_attachments"."co_report_id" IS NULL AND "issue_attachments"."issue_update_id" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_issue_attachments_issue_gallery" ON "issue_attachments" USING btree ("issue_id","is_primary","display_order","created_at");--> statement-breakpoint
CREATE INDEX "idx_issue_attachments_update" ON "issue_attachments" USING btree ("issue_update_id") WHERE "issue_attachments"."issue_update_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "idx_issue_attachments_co_report" ON "issue_attachments" USING btree ("co_report_id") WHERE "issue_attachments"."co_report_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_issue_co_reporters_issue_user" ON "issue_co_reporters" USING btree ("issue_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_issue_co_reporters_user_type" ON "issue_co_reporters" USING btree ("user_id","relation_type","created_at");--> statement-breakpoint
CREATE INDEX "idx_issue_co_reporters_issue_500m" ON "issue_co_reporters" USING btree ("issue_id","created_at") WHERE "issue_co_reporters"."relation_type" = 'co_reporter_500m';--> statement-breakpoint
CREATE INDEX "idx_issue_updates_timeline" ON "issue_updates" USING btree ("issue_id","created_at") WHERE "issue_updates"."verification_status" IN ('auto_approved', 'approved', 'pending');--> statement-breakpoint
CREATE INDEX "idx_issue_updates_moderation_queue" ON "issue_updates" USING btree ("verification_status","created_at");--> statement-breakpoint
CREATE INDEX "idx_issue_updates_pending_by_issue" ON "issue_updates" USING btree ("issue_id","created_at") WHERE "issue_updates"."verification_status" = 'pending';--> statement-breakpoint
CREATE INDEX "idx_issue_updates_author" ON "issue_updates" USING btree ("author_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_issue_updates_reviewer" ON "issue_updates" USING btree ("reviewed_by_id","reviewed_at") WHERE "issue_updates"."reviewed_by_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_issues_ticket_number" ON "issues" USING btree ("ticket_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_issues_ticket_code" ON "issues" USING btree ("ticket_code");--> statement-breakpoint
CREATE INDEX "idx_issues_location_gist" ON "issues" USING gist ("location_geog") WHERE "issues"."status" NOT IN ('draft', 'rejected');--> statement-breakpoint
CREATE INDEX "idx_issues_active_duplicate_lookup" ON "issues" USING gist ("location_geog") WHERE "issues"."status" IN ('pending', 'acknowledged', 'in_progress');--> statement-breakpoint
CREATE INDEX "idx_issues_feed_municipality_status" ON "issues" USING btree ("municipality_id","ward_id","status","published_at") WHERE "issues"."status" <> 'draft';--> statement-breakpoint
CREATE INDEX "idx_issues_category_status" ON "issues" USING btree ("municipality_id","category_id","status","published_at") WHERE "issues"."status" <> 'draft';--> statement-breakpoint
CREATE INDEX "idx_issues_pending_verification" ON "issues" USING btree ("municipality_id","pending_requests_count","published_at") WHERE "issues"."pending_requests_count" > 0 AND "issues"."status" NOT IN ('draft', 'resolved', 'rejected');--> statement-breakpoint
CREATE INDEX "idx_issues_most_supported" ON "issues" USING btree ("municipality_id","co_reporters_count","likes_count") WHERE "issues"."status" <> 'draft';--> statement-breakpoint
CREATE INDEX "idx_issues_reporter_status" ON "issues" USING btree ("reporter_id","status","created_at");--> statement-breakpoint
CREATE INDEX "idx_issues_resolved_month" ON "issues" USING btree ("municipality_id","resolved_at") WHERE "issues"."status" = 'resolved';--> statement-breakpoint
CREATE INDEX "idx_issues_search_gin" ON "issues" USING gin ("search_vector");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_municipalities_slug" ON "municipalities" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "idx_municipalities_active" ON "municipalities" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "idx_municipalities_boundary_gist" ON "municipalities" USING gist ("boundary_geog");--> statement-breakpoint
CREATE INDEX "idx_officer_jurisdictions_user_active" ON "officer_jurisdictions" USING btree ("user_id","is_active");--> statement-breakpoint
CREATE INDEX "idx_officer_jurisdictions_scope" ON "officer_jurisdictions" USING btree ("municipality_id","ward_id","category_id") WHERE "officer_jurisdictions"."is_active" = TRUE;--> statement-breakpoint
CREATE INDEX "idx_officer_jurisdictions_user_scope" ON "officer_jurisdictions" USING btree ("user_id","municipality_id","ward_id","category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_user_profiles_phone" ON "user_profiles" USING btree ("phone_e164") WHERE "user_profiles"."phone_e164" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "idx_user_profiles_home_locality" ON "user_profiles" USING btree ("home_municipality_id","home_ward_id");--> statement-breakpoint
CREATE INDEX "idx_user_profiles_active" ON "user_profiles" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_wards_municipality_number" ON "wards" USING btree ("municipality_id","ward_number");--> statement-breakpoint
CREATE INDEX "idx_wards_boundary_gist" ON "wards" USING gist ("boundary_geog");