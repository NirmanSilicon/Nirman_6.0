ALTER TABLE `hospitals` ADD `maps_url` text;
--> statement-breakpoint
ALTER TABLE `hospitals` ADD `location_verified` integer DEFAULT 1 NOT NULL;
