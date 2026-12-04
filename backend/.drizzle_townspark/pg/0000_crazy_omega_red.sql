CREATE TYPE "public"."guide_availability_status" AS ENUM('available', 'unavailable');--> statement-breakpoint
CREATE TYPE "public"."guide_payout_status" AS ENUM('pending', 'released', 'cancelled', 'negative_offset');--> statement-breakpoint
CREATE TYPE "public"."guide_application_status" AS ENUM('notApplied', 'suspended', 'pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'paid', 'failed', 'cancelled', 'expired', 'refund_requested', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."package_type" AS ENUM('destination', 'activity');--> statement-breakpoint
CREATE TYPE "public"."post_type" AS ENUM('story', 'photo');--> statement-breakpoint
CREATE TYPE "public"."possible_payment_method" AS ENUM('esewa', 'khalti');--> statement-breakpoint
CREATE TYPE "public"."possible_payment_status" AS ENUM('pending', 'paid', 'failed', 'cancelled', 'expired', 'refund_requested', 'refunded');--> statement-breakpoint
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
	"role" text DEFAULT 'user' NOT NULL,
	"banned" boolean,
	"ban_reason" text,
	"ban_expires" timestamp (6) with time zone,
	"is_guide" boolean DEFAULT false NOT NULL,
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
CREATE TABLE "destination_likes" (
	"entity_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "destination_likes_entity_id_user_id_pk" PRIMARY KEY("entity_id","user_id"),
	CONSTRAINT "destination_likes_destination_user_unique" UNIQUE("entity_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "destinations" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"overview" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"schedule" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"routes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"additional_images" jsonb NOT NULL,
	"feature_image_url" text NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"total_likes" integer DEFAULT 0 NOT NULL,
	"is_deleted" boolean DEFAULT false NOT NULL,
	"delete_reason" text,
	"search_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guide_bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guide_id" text NOT NULL,
	"service_area_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"payment_status" "payment_status" DEFAULT 'pending' NOT NULL,
	"start_time" timestamp with time zone DEFAULT now() NOT NULL,
	"end_time" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "valid_booking_time" CHECK ("guide_bookings"."end_time" > "guide_bookings"."start_time")
);
--> statement-breakpoint
CREATE TABLE "guide_breaks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guide_id" text NOT NULL,
	"start_date" timestamp with time zone DEFAULT now() NOT NULL,
	"end_date" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guide_messages" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"guide_booking_id" uuid NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message" text NOT NULL,
	"recipient_id" text NOT NULL,
	"sender_id" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guide_payments" (
	"guide_booking_id" uuid NOT NULL,
	"amount_paid" integer NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_method" "payment_method" NOT NULL,
	"payment_status" "payment_status" DEFAULT 'pending' NOT NULL,
	"payment_transaction_id" text NOT NULL,
	"raw_response" jsonb DEFAULT '{}' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guide_payout_schedule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guide_id" text NOT NULL,
	"booking_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"status" "guide_payout_status" DEFAULT 'pending' NOT NULL,
	"release_date" timestamp with time zone,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guide_reviews" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"comment" text NOT NULL,
	"guide_id" text NOT NULL,
	"rating" real NOT NULL,
	"reviewer_id" text NOT NULL,
	"booking_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guide_service_areas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"guide_id" text NOT NULL,
	"per_day_price" real NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guides" (
	"user_id" text PRIMARY KEY NOT NULL,
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"service_area_tags" text NOT NULL,
	"years_of_experience" integer DEFAULT 0 NOT NULL,
	"status" "guide_application_status" DEFAULT 'pending' NOT NULL,
	"bio" text NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"known_languages" text NOT NULL,
	"rejection_or_suspension_reason" text,
	"guideDocuments" jsonb NOT NULL,
	"payout_info" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"search_tags" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "package_bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"payment_status" "possible_payment_status" DEFAULT 'pending' NOT NULL,
	"locked_price" integer NOT NULL,
	"number_of_persons" integer DEFAULT 1 NOT NULL,
	"total_price" integer GENERATED ALWAYS AS ("locked_price" * "number_of_persons") STORED NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"choosed_payment_method" "possible_payment_method" NOT NULL,
	"payment_method_id" text NOT NULL,
	CONSTRAINT "valid_person_count" CHECK ("package_bookings"."number_of_persons" > 0)
);
--> statement-breakpoint
CREATE TABLE "package_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"amount_paid" integer NOT NULL,
	"payment_method" "possible_payment_method" NOT NULL,
	"payment_status" "possible_payment_status" DEFAULT 'pending' NOT NULL,
	"payment_transaction_id" text NOT NULL,
	"payment_lookup_id" text NOT NULL,
	"raw_response" jsonb DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "package_rating" (
	"user_id" text NOT NULL,
	"content" text,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"rating" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "package_rating_package_user_unique" UNIQUE("package_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "packages" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"overview" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"schedule" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"routes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"additional_images" jsonb NOT NULL,
	"feature_image_url" text NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"total_days" integer GENERATED ALWAYS AS (EXTRACT(DAY FROM (upper(trip_period) - lower(trip_period)))::integer) STORED NOT NULL,
	"actual_price" integer NOT NULL,
	"discounted_price" integer,
	"discount_percentage" real GENERATED ALWAYS AS (CASE
    WHEN discounted_price IS NOT NULL AND actual_price > 0
    THEN ROUND((((actual_price - discounted_price)::numeric / actual_price::numeric) * 100), 2)
    ELSE NULL
  END) STORED,
	"trip_period" "tstzrange" NOT NULL,
	"discount_period" "tstzrange",
	"type" "package_type" NOT NULL,
	CONSTRAINT "packages_actual_price_positive" CHECK ("packages"."actual_price" > 0),
	CONSTRAINT "packages_discounted_price_positive" CHECK ("packages"."discounted_price" > 0)
);
--> statement-breakpoint
CREATE TABLE "post_likes" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"entity_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	CONSTRAINT "post_likes_entity_id_user_id_pk" PRIMARY KEY("entity_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"total_likes" integer DEFAULT 0 NOT NULL,
	"is_deleted" boolean DEFAULT false NOT NULL,
	"delete_reason" text,
	"search_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"user_id" text NOT NULL,
	"type" "post_type" DEFAULT 'story' NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"image_urls" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "destination_likes" ADD CONSTRAINT "destination_likes_entity_id_destinations_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."destinations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "destination_likes" ADD CONSTRAINT "destination_likes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_bookings" ADD CONSTRAINT "guide_bookings_guide_id_guides_user_id_fk" FOREIGN KEY ("guide_id") REFERENCES "public"."guides"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_bookings" ADD CONSTRAINT "guide_bookings_service_area_id_guide_service_areas_id_fk" FOREIGN KEY ("service_area_id") REFERENCES "public"."guide_service_areas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_bookings" ADD CONSTRAINT "guide_bookings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_breaks" ADD CONSTRAINT "guide_breaks_guide_id_guides_user_id_fk" FOREIGN KEY ("guide_id") REFERENCES "public"."guides"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_messages" ADD CONSTRAINT "guide_messages_guide_booking_id_guide_bookings_id_fk" FOREIGN KEY ("guide_booking_id") REFERENCES "public"."guide_bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_messages" ADD CONSTRAINT "guide_messages_recipient_id_user_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_messages" ADD CONSTRAINT "guide_messages_sender_id_user_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_payments" ADD CONSTRAINT "guide_payments_guide_booking_id_guide_bookings_id_fk" FOREIGN KEY ("guide_booking_id") REFERENCES "public"."guide_bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_payout_schedule" ADD CONSTRAINT "guide_payout_schedule_guide_id_guides_user_id_fk" FOREIGN KEY ("guide_id") REFERENCES "public"."guides"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_payout_schedule" ADD CONSTRAINT "guide_payout_schedule_booking_id_guide_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."guide_bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_reviews" ADD CONSTRAINT "guide_reviews_guide_id_guides_user_id_fk" FOREIGN KEY ("guide_id") REFERENCES "public"."guides"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_reviews" ADD CONSTRAINT "guide_reviews_reviewer_id_user_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_reviews" ADD CONSTRAINT "guide_reviews_booking_id_guide_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."guide_bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guide_service_areas" ADD CONSTRAINT "guide_service_areas_guide_id_guides_user_id_fk" FOREIGN KEY ("guide_id") REFERENCES "public"."guides"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guides" ADD CONSTRAINT "guides_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_bookings" ADD CONSTRAINT "package_bookings_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_bookings" ADD CONSTRAINT "package_bookings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_payments" ADD CONSTRAINT "package_payments_booking_id_package_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."package_bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_rating" ADD CONSTRAINT "package_rating_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_rating" ADD CONSTRAINT "package_rating_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_likes" ADD CONSTRAINT "post_likes_entity_id_posts_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_likes" ADD CONSTRAINT "post_likes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "destination_likes_destination_id_idx" ON "destination_likes" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "destination_likes_user_id_idx" ON "destination_likes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "destinations_name_idx" ON "destinations" USING btree ("name");--> statement-breakpoint
CREATE INDEX "guide_breaks_guide_id_idx" ON "guide_breaks" USING btree ("guide_id");--> statement-breakpoint
CREATE INDEX "guide_payments_guide_booking_id_idx" ON "guide_payments" USING btree ("guide_booking_id");--> statement-breakpoint
CREATE INDEX "guide_payout_schedule_guide_id_idx" ON "guide_payout_schedule" USING btree ("guide_id");--> statement-breakpoint
CREATE INDEX "guide_payout_schedule_booking_id_idx" ON "guide_payout_schedule" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "guide_reviews_guide_id_idx" ON "guide_reviews" USING btree ("guide_id");--> statement-breakpoint
CREATE INDEX "guide_reviews_reviewer_id_idx" ON "guide_reviews" USING btree ("reviewer_id");--> statement-breakpoint
CREATE INDEX "guide_reviews_booking_id_idx" ON "guide_reviews" USING btree ("booking_id");--> statement-breakpoint
CREATE UNIQUE INDEX "one_review_per_booking" ON "guide_reviews" USING btree ("booking_id");--> statement-breakpoint
CREATE UNIQUE INDEX "guide_service_areas_guide_name_uidx" ON "guide_service_areas" USING btree ("guide_id","name");--> statement-breakpoint
CREATE INDEX "package_bookings_package_id_idx" ON "package_bookings" USING btree ("package_id");--> statement-breakpoint
CREATE INDEX "package_bookings_user_id_idx" ON "package_bookings" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "payment_method_reference_id_idx" ON "package_bookings" USING btree ("payment_method_id");--> statement-breakpoint
CREATE INDEX "package_payments_booking_id_idx" ON "package_payments" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "package_rating_package_id_idx" ON "package_rating" USING btree ("package_id");--> statement-breakpoint
CREATE INDEX "package_rating_user_id_idx" ON "package_rating" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "packages_trip_period_gist_idx" ON "packages" USING gist ("trip_period");--> statement-breakpoint
CREATE INDEX "packages_discount_period_gist_idx" ON "packages" USING gist ("discount_period");--> statement-breakpoint
CREATE INDEX "packages_name_trgm_idx" ON "packages" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "packages_name_idx" ON "packages" USING btree ("name");--> statement-breakpoint
CREATE INDEX "posts_user_id_idx" ON "posts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "posts_fts_idx" ON "posts" USING gin (to_tsvector('english', coalesce("title", '') || ' ' || coalesce("content", '')));--> statement-breakpoint
CREATE INDEX "posts_title_idx" ON "posts" USING btree ("title");