--> statement-breakpoint
-- Replace the existing duplicate guard with one that only blocks non-terminal
-- statuses. Cancelled, rejected, and no-show appointments must not prevent a
-- patient from rebooking the same doctor on the same date.
DROP TRIGGER IF EXISTS appointments_duplicate_active_guard;
CREATE TRIGGER appointments_duplicate_active_guard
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
       AND a.status NOT IN ('cancelled', 'rejected', 'no_show')
  )
BEGIN
  SELECT RAISE(ABORT, 'duplicate_active_patient_doctor_date');
END;
