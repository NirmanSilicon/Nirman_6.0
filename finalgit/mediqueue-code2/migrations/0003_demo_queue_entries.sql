DROP INDEX IF EXISTS `appointments_active_slot`;
--> statement-breakpoint
CREATE UNIQUE INDEX `appointments_active_slot` ON `appointments` (`doctor_id`,`appointment_date`,`slot_time`) WHERE status <> 'cancelled' AND is_demo = 0;
