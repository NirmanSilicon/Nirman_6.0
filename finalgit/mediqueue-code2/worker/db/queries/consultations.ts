import { and, asc, desc, eq } from 'drizzle-orm'

import type {
  ConsultationRecordResponse,
  ConsultationView,
  DoctorSummary,
  PrescriptionMedicine,
} from '../../../shared/api'
import type { Env } from '../../env'
import { badRequest, forbidden, notFound } from '../../lib/http'
import type { Db } from '../client'
import { getDb } from '../client'
import { unixNow } from '../mappers'
import { appointments, consultations, doctorProfiles, prescriptionItems } from '../schema'
import type { ConsultationRow } from '../schema'
import { getAppointmentView } from './queue'

export interface ConsultationInput {
  chiefComplaint?: string
  clinicalObservations?: string
  diagnosis?: string
  treatmentAdvice?: string
  additionalNotes?: string
  medicines: Array<{
    name: string
    dosage?: string
    frequency?: string
    duration?: string
    instructions?: string
  }>
}

function clean(value?: string | null): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function iso(seconds: number): string {
  return new Date(seconds * 1000).toISOString()
}

async function hydrate(db: Db, row: ConsultationRow): Promise<ConsultationView> {
  const [medicineRows, appointment, doctor] = await Promise.all([
    db
      .select()
      .from(prescriptionItems)
      .where(eq(prescriptionItems.consultationId, row.id))
      .orderBy(asc(prescriptionItems.position)),
    db
      .select({
        appointmentDate: appointments.appointmentDate,
        slotTime: appointments.slotTime,
        tokenNo: appointments.tokenNo,
        patientName: appointments.patientName,
      })
      .from(appointments)
      .where(eq(appointments.id, row.appointmentId))
      .get(),
    db
      .select({ specialization: doctorProfiles.specialization })
      .from(doctorProfiles)
      .where(eq(doctorProfiles.id, row.doctorId))
      .get(),
  ])

  const medicines: PrescriptionMedicine[] = medicineRows.map((medicine) => ({
    id: medicine.id,
    name: medicine.name,
    dosage: medicine.dosage,
    frequency: medicine.frequency,
    duration: medicine.duration,
    instructions: medicine.instructions,
  }))

  return {
    id: row.id,
    appointmentId: row.appointmentId,
    doctorId: row.doctorId,
    doctorName: row.doctorName,
    specialization: doctor?.specialization ?? '',
    patientId: row.patientId,
    patientName: appointment?.patientName ?? '',
    appointmentDate: appointment?.appointmentDate ?? '',
    slotTime: appointment?.slotTime ?? '',
    tokenNo: appointment?.tokenNo ?? 0,
    version: row.version,
    isLatest: row.isCurrent,
    chiefComplaint: row.chiefComplaint,
    clinicalObservations: row.clinicalObservations,
    diagnosis: row.diagnosis,
    treatmentAdvice: row.treatmentAdvice,
    additionalNotes: row.additionalNotes,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    medicines,
  }
}

async function doctorAppointment(db: Db, doctorId: string, appointmentId: string) {
  const row = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.id, appointmentId), eq(appointments.doctorId, doctorId)))
    .get()
  if (!row) throw notFound('Appointment not found in your queue')
  return row
}

/** The signed-in doctor's view of one appointment: latest record plus every version. */
export async function getDoctorConsultation(
  db: Db,
  doctorId: string,
  appointmentId: string,
): Promise<ConsultationRecordResponse> {
  const appt = await doctorAppointment(db, doctorId, appointmentId)
  const appointment = await getAppointmentView(db, appt.id)
  if (!appointment) throw notFound('Appointment not found')

  const rows = await db
    .select()
    .from(consultations)
    .where(eq(consultations.appointmentId, appt.id))
    .orderBy(desc(consultations.version))

  const history = await Promise.all(rows.map((row) => hydrate(db, row)))
  return {
    appointment,
    patientId: appt.patientId,
    consultation: history.find((entry) => entry.isLatest) ?? null,
    history,
  }
}

/**
 * Saves a new consultation version for an appointment owned by this doctor.
 * The previous current row is demoted in the same atomic batch, so exactly one
 * version is ever current and no history is lost.
 */
export async function saveConsultation(
  env: Env,
  doctor: DoctorSummary,
  appointmentId: string,
  input: ConsultationInput,
): Promise<ConsultationRecordResponse> {
  const db = getDb(env)
  const appt = await doctorAppointment(db, doctor.id, appointmentId)

  if (!appt.patientId) {
    throw badRequest(
      'Consultation records need a registered patient account, not a demo queue entry.',
      'no_patient_account',
    )
  }

  const hasNotes = Boolean(
    clean(input.chiefComplaint) ||
      clean(input.clinicalObservations) ||
      clean(input.diagnosis) ||
      clean(input.treatmentAdvice) ||
      clean(input.additionalNotes),
  )
  const medicines = input.medicines
    .map((medicine) => ({
      name: medicine.name.trim(),
      dosage: clean(medicine.dosage),
      frequency: clean(medicine.frequency),
      duration: clean(medicine.duration),
      instructions: clean(medicine.instructions),
    }))
    .filter((medicine) => medicine.name.length > 0)

  if (!hasNotes && medicines.length === 0) {
    throw badRequest(
      'Add at least one consultation note or one prescribed medicine before saving.',
      'empty_consultation',
    )
  }

  const latest = await db
    .select({ version: consultations.version })
    .from(consultations)
    .where(eq(consultations.appointmentId, appt.id))
    .orderBy(desc(consultations.version))
    .get()

  const id = crypto.randomUUID()
  const now = unixNow()
  const version = (latest?.version ?? 0) + 1

  const statements = [
    env.DB.prepare(
      'UPDATE consultations SET is_current = 0 WHERE appointment_id = ? AND is_current = 1',
    ).bind(appt.id),
    env.DB.prepare(
      `INSERT INTO consultations (
         id, appointment_id, doctor_id, patient_id, doctor_name,
         chief_complaint, clinical_observations, diagnosis, treatment_advice,
         additional_notes, version, is_current, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    ).bind(
      id,
      appt.id,
      doctor.id,
      appt.patientId,
      doctor.name,
      clean(input.chiefComplaint),
      clean(input.clinicalObservations),
      clean(input.diagnosis),
      clean(input.treatmentAdvice),
      clean(input.additionalNotes),
      version,
      now,
      now,
    ),
    ...medicines.map((medicine, index) =>
      env.DB.prepare(
        `INSERT INTO prescription_items (
           id, consultation_id, name, dosage, frequency, duration, instructions, position
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        crypto.randomUUID(),
        id,
        medicine.name,
        medicine.dosage,
        medicine.frequency,
        medicine.duration,
        medicine.instructions,
        index,
      ),
    ),
  ]

  await env.DB.batch(statements)

  return getDoctorConsultation(db, doctor.id, appt.id)
}

/** Every current consultation for this patient, newest consultation first. */
export async function listPatientConsultations(
  db: Db,
  userId: string,
): Promise<ConsultationView[]> {
  const rows = await db
    .select()
    .from(consultations)
    .where(and(eq(consultations.patientId, userId), eq(consultations.isCurrent, true)))
    .orderBy(desc(consultations.createdAt), desc(consultations.version))

  return Promise.all(rows.map((row) => hydrate(db, row)))
}

/** One record, only for the patient it belongs to. */
export async function getPatientConsultation(
  db: Db,
  userId: string,
  consultationId: string,
): Promise<ConsultationView> {
  const row = await db
    .select()
    .from(consultations)
    .where(eq(consultations.id, consultationId))
    .get()
  if (!row) throw notFound('Consultation record not found')
  if (row.patientId !== userId) {
    throw forbidden('This medical record belongs to another account')
  }
  return hydrate(db, row)
}
