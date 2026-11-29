CREATE TABLE `appointments` (
	`id` text PRIMARY KEY NOT NULL,
	`doctor_id` text NOT NULL,
	`hospital_id` text NOT NULL,
	`patient_id` text,
	`patient_name` text NOT NULL,
	`patient_phone` text,
	`appointment_date` text NOT NULL,
	`slot_time` text NOT NULL,
	`token_no` integer NOT NULL,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`reason` text,
	`is_demo` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	`started_at` integer,
	`completed_at` integer,
	FOREIGN KEY (`doctor_id`) REFERENCES `doctor_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`hospital_id`) REFERENCES `hospitals`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "appointments_token_positive" CHECK(token_no > 0),
	CONSTRAINT "appointments_demo_has_no_account" CHECK(is_demo = 0 OR patient_id IS NULL)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `appointments_doctor_date_token` ON `appointments` (`doctor_id`,`appointment_date`,`token_no`);--> statement-breakpoint
CREATE UNIQUE INDEX `appointments_active_slot` ON `appointments` (`doctor_id`,`appointment_date`,`slot_time`) WHERE status <> 'cancelled';--> statement-breakpoint
CREATE INDEX `appointments_patient_idx` ON `appointments` (`patient_id`);--> statement-breakpoint
CREATE INDEX `appointments_queue_idx` ON `appointments` (`doctor_id`,`appointment_date`,`status`);--> statement-breakpoint
CREATE TABLE `doctor_availability` (
	`id` text PRIMARY KEY NOT NULL,
	`doctor_id` text NOT NULL,
	`weekday` integer NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	FOREIGN KEY (`doctor_id`) REFERENCES `doctor_profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `doctor_availability_unique` ON `doctor_availability` (`doctor_id`,`weekday`,`start_time`);--> statement-breakpoint
CREATE INDEX `doctor_availability_doctor_idx` ON `doctor_availability` (`doctor_id`);--> statement-breakpoint
CREATE TABLE `doctor_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`hospital_id` text NOT NULL,
	`specialty_id` text,
	`name` text NOT NULL,
	`specialization` text NOT NULL,
	`qualification` text NOT NULL,
	`experience_years` integer DEFAULT 0 NOT NULL,
	`consultation_fee` integer DEFAULT 0 NOT NULL,
	`bio` text,
	`languages` text,
	`room_number` text,
	`slot_minutes` integer DEFAULT 15 NOT NULL,
	`is_demo` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`hospital_id`) REFERENCES `hospitals`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`specialty_id`) REFERENCES `specialties`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `doctor_profiles_user_id_unique` ON `doctor_profiles` (`user_id`);--> statement-breakpoint
CREATE INDEX `doctor_hospital_idx` ON `doctor_profiles` (`hospital_id`);--> statement-breakpoint
CREATE TABLE `hospital_specialties` (
	`hospital_id` text NOT NULL,
	`specialty_id` text NOT NULL,
	PRIMARY KEY(`hospital_id`, `specialty_id`),
	FOREIGN KEY (`hospital_id`) REFERENCES `hospitals`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`specialty_id`) REFERENCES `specialties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `hospitals` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`tagline` text,
	`about` text,
	`address_line` text NOT NULL,
	`locality` text NOT NULL,
	`city` text NOT NULL,
	`state` text NOT NULL,
	`pincode` text NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`phone` text,
	`is_demo` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `hospitals_city_idx` ON `hospitals` (`city`);--> statement-breakpoint
CREATE INDEX `hospitals_name_idx` ON `hospitals` (`name`);--> statement-breakpoint
CREATE TABLE `patient_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`full_name` text,
	`phone` text,
	`gender` text,
	`date_of_birth` text,
	`blood_group` text,
	`address` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `seed_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `specialties` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `specialties_name_unique` ON `specialties` (`name`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text,
	`name` text,
	`picture` text,
	`role` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
