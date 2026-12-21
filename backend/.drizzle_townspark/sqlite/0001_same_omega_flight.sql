CREATE TABLE `tt` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
ALTER TABLE `issues` ADD `municipality_id` text NOT NULL REFERENCES municipalities(id);