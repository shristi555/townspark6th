ALTER TABLE `issues` ADD `is_deleted` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `issues` ADD `delete_reason` text;--> statement-breakpoint
ALTER TABLE `issues` ADD `deleted_at` text;--> statement-breakpoint
ALTER TABLE `issues` ADD `deleted_by` text REFERENCES user(id);--> statement-breakpoint
CREATE INDEX `idx_issues_is_deleted` ON `issues` (`is_deleted`);