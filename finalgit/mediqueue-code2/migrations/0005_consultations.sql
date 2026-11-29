CREATE TABLE `consultations` (
	`id` text PRIMARY KEY NOT NULL,
	`appointment_id` text NOT NULL,
	`doctor_id` text NOT NULL,
	`patient_id` text,
	`doctor_name` text NOT NULL,
	`chief_complaint` text,
	`clinical_observations` text,
	`diagnosis` text,
	`treatment_advice` text,
	`additional_notes` text,
	`version` integer DEFAULT 1 NOT NULL,
	`is_current` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`appointment_id`) REFERENCES `appointments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`doctor_id`) REFERENCES `doctor_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `consultations_appointment_version` ON `consultations` (`appointment_id`,`version`);
--> statement-breakpoint
CREATE INDEX `consultations_patient_idx` ON `consultations` (`patient_id`);
--> statement-breakpoint
CREATE INDEX `consultations_doctor_idx` ON `consultations` (`doctor_id`);
--> statement-breakpoint
CREATE TABLE `prescription_items` (
	`id` text PRIMARY KEY NOT NULL,
	`consultation_id` text NOT NULL,
	`name` text NOT NULL,
	`dosage` text,
	`frequency` text,
	`duration` text,
	`instructions` text,
	`position` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`consultation_id`) REFERENCES `consultations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `prescription_items_consultation_idx` ON `prescription_items` (`consultation_id`);
