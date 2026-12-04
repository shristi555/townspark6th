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
	`role` text DEFAULT 'user' NOT NULL,
	`banned` integer,
	`ban_reason` text,
	`ban_expires` integer,
	`is_guide` integer DEFAULT false NOT NULL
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
CREATE TABLE `destination_likes` (
	`entity_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`entity_id`, `user_id`),
	FOREIGN KEY (`entity_id`) REFERENCES `destinations`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `destination_likes_destination_id_idx` ON `destination_likes` (`entity_id`);--> statement-breakpoint
CREATE INDEX `destination_likes_user_id_idx` ON `destination_likes` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `destination_likes_destination_user_unique` ON `destination_likes` (`entity_id`,`user_id`);--> statement-breakpoint
CREATE TABLE `destinations` (
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`overview` text DEFAULT '{}' NOT NULL,
	`schedule` text DEFAULT '[]' NOT NULL,
	`routes` text DEFAULT '[]' NOT NULL,
	`additional_images` text NOT NULL,
	`feature_image_url` text NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`total_likes` integer DEFAULT 0 NOT NULL,
	`is_deleted` integer DEFAULT false NOT NULL,
	`delete_reason` text,
	`search_tags` text DEFAULT '[]' NOT NULL,
	`is_featured` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE INDEX `destinations_name_idx` ON `destinations` (`name`);--> statement-breakpoint
CREATE TABLE `guide_bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`guide_id` text NOT NULL,
	`service_area_id` text NOT NULL,
	`user_id` text NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`start_time` integer NOT NULL,
	`end_time` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`guide_id`) REFERENCES `guides`(`user_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`service_area_id`) REFERENCES `guide_service_areas`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "valid_booking_time" CHECK("guide_bookings"."end_time" > "guide_bookings"."start_time")
);
--> statement-breakpoint
CREATE TABLE `guide_breaks` (
	`id` text PRIMARY KEY NOT NULL,
	`guide_id` text NOT NULL,
	`start_date` integer NOT NULL,
	`end_date` integer NOT NULL,
	FOREIGN KEY (`guide_id`) REFERENCES `guides`(`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guide_breaks_guide_id_idx` ON `guide_breaks` (`guide_id`);--> statement-breakpoint
CREATE TABLE `guide_messages` (
	`created_at` integer NOT NULL,
	`guide_booking_id` text NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`message` text NOT NULL,
	`recipient_id` text NOT NULL,
	`sender_id` text NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`guide_booking_id`) REFERENCES `guide_bookings`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sender_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `guide_payments` (
	`guide_booking_id` text NOT NULL,
	`amount_paid` integer NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`payment_method` text NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`payment_transaction_id` text NOT NULL,
	`raw_response` text DEFAULT '{}' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`guide_booking_id`) REFERENCES `guide_bookings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guide_payments_guide_booking_id_idx` ON `guide_payments` (`guide_booking_id`);--> statement-breakpoint
CREATE TABLE `guide_payout_schedule` (
	`id` text PRIMARY KEY NOT NULL,
	`guide_id` text NOT NULL,
	`booking_id` text NOT NULL,
	`amount` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`release_date` integer,
	`description` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`guide_id`) REFERENCES `guides`(`user_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`booking_id`) REFERENCES `guide_bookings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guide_payout_schedule_guide_id_idx` ON `guide_payout_schedule` (`guide_id`);--> statement-breakpoint
CREATE INDEX `guide_payout_schedule_booking_id_idx` ON `guide_payout_schedule` (`booking_id`);--> statement-breakpoint
CREATE TABLE `guide_reviews` (
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`comment` text NOT NULL,
	`guide_id` text NOT NULL,
	`rating` real NOT NULL,
	`reviewer_id` text NOT NULL,
	`booking_id` text NOT NULL,
	FOREIGN KEY (`guide_id`) REFERENCES `guides`(`user_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reviewer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`booking_id`) REFERENCES `guide_bookings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `guide_reviews_guide_id_idx` ON `guide_reviews` (`guide_id`);--> statement-breakpoint
CREATE INDEX `guide_reviews_reviewer_id_idx` ON `guide_reviews` (`reviewer_id`);--> statement-breakpoint
CREATE INDEX `guide_reviews_booking_id_idx` ON `guide_reviews` (`booking_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `one_review_per_booking` ON `guide_reviews` (`booking_id`);--> statement-breakpoint
CREATE TABLE `guide_service_areas` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`name` text NOT NULL,
	`guide_id` text NOT NULL,
	`per_day_price` real NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`guide_id`) REFERENCES `guides`(`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guide_service_areas_guide_name_uidx` ON `guide_service_areas` (`guide_id`,`name`);--> statement-breakpoint
CREATE TABLE `guides` (
	`user_id` text PRIMARY KEY NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`service_area_tags` text NOT NULL,
	`years_of_experience` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`bio` text NOT NULL,
	`isActive` integer DEFAULT true NOT NULL,
	`known_languages` text NOT NULL,
	`rejection_or_suspension_reason` text,
	`guideDocuments` text NOT NULL,
	`payout_info` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`search_tags` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `package_bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`package_id` text NOT NULL,
	`user_id` text NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`locked_price` integer NOT NULL,
	`number_of_persons` integer DEFAULT 1 NOT NULL,
	`total_price` integer GENERATED ALWAYS AS ("locked_price" * "number_of_persons") VIRTUAL NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`choosed_payment_method` text NOT NULL,
	`payment_method_id` text NOT NULL,
	FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "valid_person_count" CHECK("package_bookings"."number_of_persons" > 0)
);
--> statement-breakpoint
CREATE INDEX `package_bookings_package_id_idx` ON `package_bookings` (`package_id`);--> statement-breakpoint
CREATE INDEX `package_bookings_user_id_idx` ON `package_bookings` (`user_id`);--> statement-breakpoint
CREATE INDEX `payment_method_reference_id_idx` ON `package_bookings` (`payment_method_id`);--> statement-breakpoint
CREATE TABLE `package_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`amount_paid` integer NOT NULL,
	`payment_method` text NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`payment_transaction_id` text NOT NULL,
	`payment_lookup_id` text NOT NULL,
	`raw_response` text DEFAULT '{}' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `package_bookings`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `package_payments_booking_id_idx` ON `package_payments` (`booking_id`);--> statement-breakpoint
CREATE TABLE `package_rating` (
	`user_id` text NOT NULL,
	`content` text,
	`id` text PRIMARY KEY NOT NULL,
	`package_id` text NOT NULL,
	`rating` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`package_id`) REFERENCES `packages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `package_rating_package_id_idx` ON `package_rating` (`package_id`);--> statement-breakpoint
CREATE INDEX `package_rating_user_id_idx` ON `package_rating` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `package_rating_package_user_unique` ON `package_rating` (`package_id`,`user_id`);--> statement-breakpoint
CREATE TABLE `packages` (
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`overview` text DEFAULT '{}' NOT NULL,
	`schedule` text DEFAULT '[]' NOT NULL,
	`routes` text DEFAULT '[]' NOT NULL,
	`additional_images` text NOT NULL,
	`feature_image_url` text NOT NULL,
	`is_featured` integer DEFAULT false NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`total_days` integer GENERATED ALWAYS AS (CAST(julianday(json_extract(trip_period, '$[1]')) - julianday(json_extract(trip_period, '$[0]')) AS INTEGER)) VIRTUAL NOT NULL,
	`actual_price` integer NOT NULL,
	`discounted_price` integer,
	`discount_percentage` real GENERATED ALWAYS AS (CASE
    WHEN discounted_price IS NOT NULL AND actual_price > 0
    THEN ROUND((CAST((actual_price - discounted_price) AS REAL) / actual_price) * 100, 2)
    ELSE NULL
  END) VIRTUAL,
	`trip_period` text NOT NULL,
	`discount_period` text,
	`type` text NOT NULL,
	CONSTRAINT "packages_actual_price_positive" CHECK("packages"."actual_price" > 0),
	CONSTRAINT "packages_discounted_price_positive" CHECK("packages"."discounted_price" > 0)
);
--> statement-breakpoint
CREATE INDEX `packages_name_idx` ON `packages` (`name`);--> statement-breakpoint
CREATE TABLE `post_likes` (
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`entity_id` text NOT NULL,
	`user_id` text NOT NULL,
	PRIMARY KEY(`entity_id`, `user_id`),
	FOREIGN KEY (`entity_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`total_likes` integer DEFAULT 0 NOT NULL,
	`is_deleted` integer DEFAULT false NOT NULL,
	`delete_reason` text,
	`search_tags` text DEFAULT '[]' NOT NULL,
	`user_id` text NOT NULL,
	`type` text DEFAULT 'story' NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`image_urls` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `posts_user_id_idx` ON `posts` (`user_id`);--> statement-breakpoint
CREATE INDEX `posts_title_idx` ON `posts` (`title`);