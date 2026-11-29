CREATE TABLE `booking_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`ip_hash` text NOT NULL,
	`outcome` text DEFAULT 'pending' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `booking_attempts_patient_idx` ON `booking_attempts` (`patient_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `booking_attempts_ip_idx` ON `booking_attempts` (`ip_hash`,`created_at`);--> statement-breakpoint
CREATE TABLE `booking_challenges` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`patient_id` text NOT NULL,
	`requires_answer` integer DEFAULT false NOT NULL,
	`answer_hash` text,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `booking_challenges_patient_idx` ON `booking_challenges` (`patient_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `booking_idempotency` (
	`patient_id` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`request_hash` text NOT NULL,
	`appointment_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`patient_id`, `idempotency_key`)
);
--> statement-breakpoint
CREATE TABLE `booking_restrictions` (
	`patient_id` text PRIMARY KEY NOT NULL,
	`restricted_until` integer NOT NULL,
	`reason` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `security_events` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`patient_id` text,
	`ip_hash` text,
	`details` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `security_events_kind_idx` ON `security_events` (`kind`,`created_at`);--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS appointments_duplicate_active_guard
BEFORE INSERT ON appointments
FOR EACH ROW
WHEN NEW.is_demo = 0
  AND NEW.status <> 'cancelled'
  AND NEW.patient_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM appointments a
     WHERE a.patient_id = NEW.patient_id
       AND a.doctor_id = NEW.doctor_id
       AND a.appointment_date = NEW.appointment_date
       AND a.is_demo = 0
       AND a.status <> 'cancelled'
  )
BEGIN
  SELECT RAISE(ABORT, 'duplicate_active_patient_doctor_date');
END;
