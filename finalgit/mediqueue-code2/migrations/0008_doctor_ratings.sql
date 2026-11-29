CREATE TABLE `doctor_ratings` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`doctor_id` text NOT NULL,
	`appointment_id` text NOT NULL,
	`rating` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`doctor_id`) REFERENCES `doctor_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`appointment_id`) REFERENCES `appointments`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "doctor_ratings_value_range" CHECK(rating >= 1 AND rating <= 5)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `doctor_ratings_appointment_unique` ON `doctor_ratings` (`appointment_id`);--> statement-breakpoint
CREATE INDEX `doctor_ratings_doctor_idx` ON `doctor_ratings` (`doctor_id`);--> statement-breakpoint
CREATE INDEX `doctor_ratings_patient_idx` ON `doctor_ratings` (`patient_id`);
