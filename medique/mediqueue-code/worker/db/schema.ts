import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

const now = sql`(unixepoch())`

export const users = sqliteTable('users', {
  /** MediQueue account id (`user.sub`). Never derived from client input. */
  id: text('id').primaryKey(),
  email: text('email'),
  name: text('name'),
  picture: text('picture'),
  /** 'patient' | 'doctor' | null while onboarding. */
  role: text('role'),
  /** True only after a single-use token sent to this address was confirmed. */
  emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at').notNull().default(now),
  updatedAt: integer('updated_at').notNull().default(now),
})

export const patientProfiles = sqliteTable('patient_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  fullName: text('full_name'),
  phone: text('phone'),
  gender: text('gender'),
  /** Self-reported age in years, collected at registration. */
  age: integer('age'),
  dateOfBirth: text('date_of_birth'),
  bloodGroup: text('blood_group'),
  address: text('address'),
})

/**
 * Email/password sign-in. Each credential row is its own identity, so the
 * same person can hold a patient account and a doctor account under two
 * different email addresses.
 */
export const authCredentials = sqliteTable(
  'auth_credentials',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Stored lower-cased; one identity per address. */
    email: text('email').notNull().unique(),
    /** PBKDF2-SHA256: `pbkdf2$iterations$salt$hash`, never the raw password. */
    passwordHash: text('password_hash').notNull(),
    createdAt: integer('created_at').notNull().default(now),
  },
)

/** Opaque server-side sessions; only the SHA-256 of the cookie token is stored. */
export const authSessions = sqliteTable(
  'auth_sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: integer('expires_at').notNull(),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [index('auth_sessions_user_idx').on(t.userId)],
)

/**
 * Single-use password-reset tokens. Only the SHA-256 of the token is stored, so
 * a database read cannot reset an account.
 */
export const passwordResetTokens = sqliteTable(
  'password_reset_tokens',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: integer('expires_at').notNull(),
    usedAt: integer('used_at'),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [index('password_reset_user_idx').on(t.userId)],
)

/**
 * Single-use email-ownership proofs. Only the SHA-256 of the token is stored,
 * and the token is bound to the address it was sent to when it is issued.
 */
export const emailVerificationTokens = sqliteTable(
  'email_verification_tokens',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    expiresAt: integer('expires_at').notNull(),
    usedAt: integer('used_at'),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [index('email_verification_user_idx').on(t.userId, t.createdAt)],
)

export const specialties = sqliteTable('specialties', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description'),
})

export const hospitals = sqliteTable(
  'hospitals',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    tagline: text('tagline'),
    about: text('about'),
    addressLine: text('address_line').notNull(),
    locality: text('locality').notNull(),
    city: text('city').notNull(),
    state: text('state').notNull(),
    pincode: text('pincode').notNull(),
    latitude: real('latitude').notNull(),
    longitude: real('longitude').notNull(),
    phone: text('phone'),
    /** Exact Google Maps link, only set once the location has been verified. */
    mapsUrl: text('maps_url'),
    /** 0 while the street location is unconfirmed: no map or directions shown. */
    locationVerified: integer('location_verified', { mode: 'boolean' }).notNull().default(true),
    /** Seeded content is fictional and must be labelled as demo data in the UI. */
    isDemo: integer('is_demo', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [index('hospitals_city_idx').on(t.city), index('hospitals_name_idx').on(t.name)],
)

export const hospitalSpecialties = sqliteTable(
  'hospital_specialties',
  {
    hospitalId: text('hospital_id')
      .notNull()
      .references(() => hospitals.id, { onDelete: 'cascade' }),
    specialtyId: text('specialty_id')
      .notNull()
      .references(() => specialties.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.hospitalId, t.specialtyId] })],
)

export const doctorProfiles = sqliteTable(
  'doctor_profiles',
  {
    id: text('id').primaryKey(),
    /** Null for an unclaimed demo profile; set to the signed-in user when claimed. */
    userId: text('user_id').unique(),
    hospitalId: text('hospital_id')
      .notNull()
      .references(() => hospitals.id, { onDelete: 'cascade' }),
    specialtyId: text('specialty_id').references(() => specialties.id),
    name: text('name').notNull(),
    specialization: text('specialization').notNull(),
    qualification: text('qualification').notNull(),
    experienceYears: integer('experience_years').notNull().default(0),
    consultationFee: integer('consultation_fee').notNull().default(0),
    /** Contact number supplied at self-registration. */
    phone: text('phone'),
    /** Optional avatar URL supplied at self-registration. */
    picture: text('picture'),
    bio: text('bio'),
    languages: text('languages'),
    roomNumber: text('room_number'),
    slotMinutes: integer('slot_minutes').notNull().default(15),
    isDemo: integer('is_demo', { mode: 'boolean' }).notNull().default(true),
    /** Set when a duplicate profile is deactivated; kept for history and its account. */
    archivedAt: integer('archived_at'),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [index('doctor_hospital_idx').on(t.hospitalId)]
)

export const doctorAvailability = sqliteTable(
  'doctor_availability',
  {
    id: text('id').primaryKey(),
    doctorId: text('doctor_id')
      .notNull()
      .references(() => doctorProfiles.id, { onDelete: 'cascade' }),
    /** 0 = Sunday ... 6 = Saturday */
    weekday: integer('weekday').notNull(),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
  },
  (t) => [
    uniqueIndex('doctor_availability_unique').on(t.doctorId, t.weekday, t.startTime),
    index('doctor_availability_doctor_idx').on(t.doctorId),
  ],
)

export const appointments = sqliteTable(
  'appointments',
  {
    id: text('id').primaryKey(),
    doctorId: text('doctor_id')
      .notNull()
      .references(() => doctorProfiles.id, { onDelete: 'cascade' }),
    hospitalId: text('hospital_id')
      .notNull()
      .references(() => hospitals.id, { onDelete: 'cascade' }),
    patientId: text('patient_id').references(() => users.id, { onDelete: 'set null' }),
    /** Snapshot of the patient name at booking time (demo rows have no account). */
    patientName: text('patient_name').notNull(),
    patientPhone: text('patient_phone'),
    /** Local (Asia/Kolkata) calendar date, 'YYYY-MM-DD'. */
    appointmentDate: text('appointment_date').notNull(),
    /** Local start time, 'HH:MM'. */
    slotTime: text('slot_time').notNull(),
    tokenNo: integer('token_no').notNull(),
    status: text('status').notNull().default('scheduled'),
    reason: text('reason'),
    isDemo: integer('is_demo', { mode: 'boolean' }).notNull().default(false),
    /** Hashed request source at booking time, used for source-level abuse caps. */
    sourceHash: text('source_hash'),
    createdAt: integer('created_at').notNull().default(now),
    updatedAt: integer('updated_at').notNull().default(now),
    startedAt: integer('started_at'),
    completedAt: integer('completed_at'),
  },
  (t) => [
    uniqueIndex('appointments_doctor_date_token').on(t.doctorId, t.appointmentDate, t.tokenNo),
    // Demo queue entries are not bookable slots, so they are excluded from the
    // one-booking-per-slot rule.
    uniqueIndex('appointments_active_slot')
      .on(t.doctorId, t.appointmentDate, t.slotTime)
      .where(sql`status <> 'cancelled' AND is_demo = 0`),
    index('appointments_patient_idx').on(t.patientId),
    index('appointments_queue_idx').on(t.doctorId, t.appointmentDate, t.status),
    index('appointments_source_idx').on(t.sourceHash, t.status),
    check('appointments_token_positive', sql`token_no > 0`),
    check(
      'appointments_demo_has_no_account',
      sql`is_demo = 0 OR patient_id IS NULL`,
    ),
  ],
)

/**
 * One consultation per appointment version. A save inserts a new version and
 * marks the previous ones `is_current = 0`, so history is kept intact while
 * both dashboards read the same `is_current` row.
 */
export const consultations = sqliteTable(
  'consultations',
  {
    id: text('id').primaryKey(),
    appointmentId: text('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'cascade' }),
    doctorId: text('doctor_id')
      .notNull()
      .references(() => doctorProfiles.id, { onDelete: 'cascade' }),
    patientId: text('patient_id').references(() => users.id, { onDelete: 'set null' }),
    /** Snapshot of the doctor name at save time. */
    doctorName: text('doctor_name').notNull(),
    chiefComplaint: text('chief_complaint'),
    clinicalObservations: text('clinical_observations'),
    diagnosis: text('diagnosis'),
    treatmentAdvice: text('treatment_advice'),
    additionalNotes: text('additional_notes'),
    version: integer('version').notNull().default(1),
    isCurrent: integer('is_current', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at').notNull().default(now),
    updatedAt: integer('updated_at').notNull().default(now),
  },
  (t) => [
    uniqueIndex('consultations_appointment_version').on(t.appointmentId, t.version),
    index('consultations_patient_idx').on(t.patientId),
    index('consultations_doctor_idx').on(t.doctorId),
  ],
)

/**
 * One row per queue event a patient should be told about. The id is derived
 * from the appointment and kind, and the unique index enforces at most one
 * notification per event even when several requests reconcile at once.
 */
export const queueNotifications = sqliteTable(
  'queue_notifications',
  {
    id: text('id').primaryKey(),
    patientId: text('patient_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    appointmentId: text('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'cascade' }),
    doctorId: text('doctor_id')
      .notNull()
      .references(() => doctorProfiles.id, { onDelete: 'cascade' }),
    doctorName: text('doctor_name').notNull(),
    tokenNo: integer('token_no').notNull(),
    kind: text('kind').notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    queueAhead: integer('queue_ahead').notNull(),
    appointmentStatus: text('appointment_status').notNull(),
    createdAt: integer('created_at').notNull().default(now),
    readAt: integer('read_at'),
  },
  (t) => [
    uniqueIndex('queue_notifications_event').on(t.appointmentId, t.kind),
    index('queue_notifications_patient_idx').on(t.patientId, t.createdAt),
  ],
)

/** A prescribed medicine. Rows belong to exactly one consultation version. */
export const prescriptionItems = sqliteTable(
  'prescription_items',
  {
    id: text('id').primaryKey(),
    consultationId: text('consultation_id')
      .notNull()
      .references(() => consultations.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    dosage: text('dosage'),
    frequency: text('frequency'),
    duration: text('duration'),
    instructions: text('instructions'),
    position: integer('position').notNull().default(0),
  },
  (t) => [index('prescription_items_consultation_idx').on(t.consultationId)],
)

export const doctorRatings = sqliteTable(
  'doctor_ratings',
  {
    id: text('id').primaryKey(),
    patientId: text('patient_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    doctorId: text('doctor_id')
      .notNull()
      .references(() => doctorProfiles.id, { onDelete: 'cascade' }),
    appointmentId: text('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [
    uniqueIndex('doctor_ratings_appointment_unique').on(t.appointmentId),
    index('doctor_ratings_doctor_idx').on(t.doctorId),
    index('doctor_ratings_patient_idx').on(t.patientId),
    check('doctor_ratings_value_range', sql`rating >= 1 AND rating <= 5`),
  ],
)

/**
 * One row per attempt to create a booking. Rows are inserted atomically against
 * the per-minute allowance, so concurrent requests cannot exceed the limit.
 * `outcome` is `pending`, `booked` or `rejected`.
 */
export const bookingAttempts = sqliteTable(
  'booking_attempts',
  {
    id: text('id').primaryKey(),
    patientId: text('patient_id').notNull(),
    /** SHA-256 prefix of the request IP; the raw address is never stored. */
    ipHash: text('ip_hash').notNull(),
    outcome: text('outcome').notNull().default('pending'),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [
    index('booking_attempts_patient_idx').on(t.patientId, t.createdAt),
    index('booking_attempts_ip_idx').on(t.ipHash, t.createdAt),
  ],
)

/**
 * Idempotency keys make a retried request return the appointment it created
 * rather than booking a second one. The pair is unique per patient.
 */
export const bookingIdempotency = sqliteTable(
  'booking_idempotency',
  {
    patientId: text('patient_id').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    requestHash: text('request_hash').notNull(),
    appointmentId: text('appointment_id').notNull(),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [primaryKey({ columns: [t.patientId, t.idempotencyKey] })],
)

/**
 * Short-lived, single-use handshake tokens for the booking API. A token is
 * stored as a hash; when verification is required it also binds the expected
 * answer to the token, so the answer is never trusted from the client alone.
 */
export const bookingChallenges = sqliteTable(
  'booking_challenges',
  {
    tokenHash: text('token_hash').primaryKey(),
    patientId: text('patient_id').notNull(),
    requiresAnswer: integer('requires_answer', { mode: 'boolean' }).notNull().default(false),
    answerHash: text('answer_hash'),
    expiresAt: integer('expires_at').notNull(),
    usedAt: integer('used_at'),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [index('booking_challenges_patient_idx').on(t.patientId, t.createdAt)],
)

/** A temporary, account-scoped booking pause after repeated rate-limit abuse. */
export const bookingRestrictions = sqliteTable('booking_restrictions', {
  patientId: text('patient_id').primaryKey(),
  restrictedUntil: integer('restricted_until').notNull(),
  reason: text('reason'),
  createdAt: integer('created_at').notNull().default(now),
})

/**
 * A short, source-scoped pause after persistent multi-account abuse. It is
 * deliberately time-boxed: a shared clinic or household network must recover
 * without operator action once the burst stops.
 */
export const sourceRestrictions = sqliteTable('source_restrictions', {
  sourceHash: text('source_hash').primaryKey(),
  restrictedUntil: integer('restricted_until').notNull(),
  reason: text('reason'),
  createdAt: integer('created_at').notNull().default(now),
})

/** Security audit trail. Details never include passwords, tokens or raw IPs. */
export const securityEvents = sqliteTable(
  'security_events',
  {
    id: text('id').primaryKey(),
    kind: text('kind').notNull(),
    patientId: text('patient_id'),
    ipHash: text('ip_hash'),
    details: text('details'),
    createdAt: integer('created_at').notNull().default(now),
  },
  (t) => [index('security_events_kind_idx').on(t.kind, t.createdAt)],
)

export const seedMeta = sqliteTable('seed_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: integer('updated_at').notNull().default(now),
})

export type UserRow = typeof users.$inferSelect
export type HospitalRow = typeof hospitals.$inferSelect
export type DoctorRow = typeof doctorProfiles.$inferSelect
export type AppointmentRow = typeof appointments.$inferSelect
export type ConsultationRow = typeof consultations.$inferSelect
export type PrescriptionItemRow = typeof prescriptionItems.$inferSelect
export type QueueNotificationRow = typeof queueNotifications.$inferSelect
