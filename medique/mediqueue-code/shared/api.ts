/** Shared API contract between the Cloudflare Worker and the React app. */

export type Role = 'patient' | 'doctor'

/** Directory ordering: alphabetical, or nearest-first when a location is known. */
export type HospitalSort = 'name' | 'distance'

export type AppointmentStatus =
  | 'scheduled'
  | 'waiting'
  | 'checked_in'
  | 'in_consultation'
  | 'completed'
  | 'cancelled'
  | 'no_show'

export const ACTIVE_QUEUE_STATUSES: AppointmentStatus[] = [
  'waiting',
  'checked_in',
  'in_consultation',
  'scheduled',
]

/** How the current session was authenticated. */
export type AuthMethod = 'credentials' | 'demo'

export interface SessionUser {
  sub: string
  name: string | null
  email: string | null
  picture: string | null
  role: Role | null
  /** True once the stored email address has been confirmed by its owner. */
  emailVerified: boolean
}

export interface EmailVerificationRequestResponse {
  ok: true
  alreadyVerified: boolean
  emailSent: boolean
  /** Present only on loopback development without a mail provider. */
  devVerifyUrl?: string
}

export interface PatientProfile {
  fullName: string | null
  phone: string | null
  gender: string | null
  age: number | null
  dateOfBirth: string | null
  bloodGroup: string | null
  address: string | null
}

export interface HospitalRef {
  id: string
  name: string
  addressLine: string
  locality: string
  city: string
  state: string
  pincode: string
  latitude: number
  longitude: number
  phone: string | null
}

export interface DoctorSummary {
  id: string
  name: string
  specialization: string
  qualification: string
  experienceYears: number
  consultationFee: number
  phone: string | null
  picture: string | null
  roomNumber: string | null
  /** Aggregate patient rating (1–5), or null when no ratings exist. */
  ratingAverage: number | null
  /** Total number of valid patient ratings. */
  ratingCount: number
  languages: string | null
  slotMinutes: number
  isDemo: boolean
  hospitalId: string
  hospitalName: string
  hospitalLocality: string
  hospitalCity: string
}

export interface HospitalSummary {
  id: string
  name: string
  tagline: string | null
  addressLine: string
  locality: string
  city: string
  state: string
  pincode: string
  latitude: number
  longitude: number
  phone: string | null
  /** Exact supplied Google Maps link; null until the location is verified. */
  mapsUrl: string | null
  locationVerified: boolean
  isDemo: boolean
  specialties: string[]
  doctorCount: number
  /** Approximate great-circle distance in km from the caller; null without a location. */
  distanceKm: number | null
}

export interface HospitalDetail extends HospitalSummary {
  about: string | null
  doctors: DoctorSummary[]
}

export interface Specialty {
  id: string
  name: string
  description: string | null
}

export interface AvailabilityBlock {
  weekday: number
  startTime: string
  endTime: string
}

/** A doctor's editable weekly schedule. Slots are generated from it. */
export interface DoctorSchedule {
  slotMinutes: number
  availability: AvailabilityBlock[]
}

export interface DoctorDetail extends DoctorSummary {
  bio: string | null
  availability: AvailabilityBlock[]
  hospital: HospitalRef
}

export interface Slot {
  time: string
  available: boolean
}

export interface SlotDay {
  date: string
  weekday: number
  slots: Slot[]
}

/** Server-issued proof that a booking request came through the booking flow. */
export interface BookingChallenge {
  token: string
  /** Present only when the server wants an explicit human check. */
  question: string | null
  requiresAnswer: boolean
  expiresAt: number
}

export interface AppointmentView {
  id: string
  tokenNo: number
  status: AppointmentStatus
  appointmentDate: string
  slotTime: string
  patientName: string
  patientPhone: string | null
  reason: string | null
  isDemo: boolean
  doctorId: string
  doctorName: string
  specialization: string
  hospitalId: string
  hospitalName: string
  hospitalLocality: string
  hospitalCity: string
  createdAt: string
  /** Patient's submitted rating for this appointment, or null when unrated. */
  rating: number | null
  /** Position in the live queue for that doctor/date (1 = next). Null when not waiting. */
  queuePosition: number | null
  /** How many active patients are ahead of this one. */
  queueAhead: number | null
  /** Active patients for the same doctor/date, any token. */
  activeInQueue: number
}

export interface QueueStats {
  total: number
  scheduled: number
  waiting: number
  checkedIn: number
  inConsultation: number
  completed: number
  noShow: number
  cancelled: number
  lastIssuedToken: number
}

export interface DoctorQueueResponse {
  date: string
  doctor: DoctorSummary
  appointments: AppointmentView[]
  stats: QueueStats
  /** Token currently in consultation, or null when nobody is being served. */
  servingToken: number | null
  /** Lowest-token patient still waiting to be called, or null when empty. */
  nextToken: number | null
}

/** One medicine exactly as the doctor entered it. Never generated by the server. */
export interface PrescriptionMedicine {
  id: string
  name: string
  dosage: string | null
  frequency: string | null
  duration: string | null
  instructions: string | null
}

export interface ConsultationView {
  id: string
  appointmentId: string
  doctorId: string
  doctorName: string
  specialization: string
  patientId: string | null
  patientName: string
  appointmentDate: string
  slotTime: string
  tokenNo: number
  version: number
  isLatest: boolean
  chiefComplaint: string | null
  clinicalObservations: string | null
  diagnosis: string | null
  treatmentAdvice: string | null
  additionalNotes: string | null
  /** ISO timestamp of when this version was saved. */
  createdAt: string
  updatedAt: string
  medicines: PrescriptionMedicine[]
}

/** Doctor-facing view of one appointment's consultation and its full version history. */
export interface ConsultationRecordResponse {
  appointment: AppointmentView
  patientId: string | null
  /** Latest saved version, or null when nothing has been saved yet. */
  consultation: ConsultationView | null
  /** Newest first, including the latest version. */
  history: ConsultationView[]
}

export type QueueNotificationKind = 'approaching' | 'next'

/** One stored queue notification, always scoped to the signed-in patient. */
export interface QueueNotificationView {
  id: string
  appointmentId: string
  doctorId: string
  doctorName: string
  tokenNo: number
  kind: QueueNotificationKind
  title: string
  message: string
  /** Active patients ahead at the moment the notification was generated. */
  queueAhead: number
  appointmentStatus: AppointmentStatus
  createdAt: string
  read: boolean
}

export interface NotificationCenterResponse {
  notifications: QueueNotificationView[]
  unreadCount: number
  /** Configurable threshold: alerts start at this many patients ahead or fewer. */
  threshold: number
}

export interface MeResponse {
  user: SessionUser
  patient: PatientProfile | null
  doctor: DoctorSummary | null
  authMethod: AuthMethod | null
  devAuth: boolean
}

export interface ConfigResponse {
  devAuth: boolean
}

export interface RatingResponse {
  rating: number
  doctorRatingAverage: number | null
  doctorRatingCount: number
}
