import type {
  AppointmentView,
  AvailabilityBlock,
  BookingChallenge,
  ConfigResponse,
  ConsultationRecordResponse,
  ConsultationView,
  NotificationCenterResponse,
  DoctorDetail,
  DoctorQueueResponse,
  DoctorSchedule,
  DoctorSummary,
  EmailVerificationRequestResponse,
  HospitalDetail,
  HospitalSort,
  HospitalSummary,
  MeResponse,
  RatingResponse,
  Role,
  SlotDay,
  Specialty,
} from '@shared/api'

export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers: {
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  })

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const error = (payload as { error?: { code?: string; message?: string } } | null)?.error
    throw new ApiError(
      response.status,
      error?.code ?? 'request_failed',
      error?.message ?? `Request failed (${response.status})`,
    )
  }

  return payload as T
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export interface PatientRegistrationPayload {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  phone?: string
  age?: number
  gender?: 'female' | 'male' | 'other' | 'prefer_not_to_say'
}

export interface DoctorRegistrationPayload {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  phone?: string
  specialtyId: string
  qualification: string
  experienceYears: number
  consultationFee: number
  clinicName: string
  clinicAddress: string
  picture?: string
}

export interface BookingPayload {
  doctorId: string
  date: string
  slotTime: string
  patientName: string
  patientPhone?: string
  reason?: string
  challengeToken?: string
  challengeAnswer?: string
  /** Honeypot; always empty for a real patient. */
  website?: string
}

export interface ConsultationPayload {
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

export const api = {
  config: () => request<ConfigResponse>('/api/config'),
  me: () => request<MeResponse>('/api/me'),

  onboarding: (body: { role: Role; fullName?: string; phone?: string }) =>
    request<MeResponse>('/api/onboarding', { method: 'POST', body: JSON.stringify(body) }),

  registerPatient: (body: PatientRegistrationPayload) =>
    request<MeResponse>('/api/auth/register/patient', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  registerDoctor: (body: DoctorRegistrationPayload) =>
    request<MeResponse>('/api/auth/register/doctor', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string; role: Role }) =>
    request<MeResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  requestEmailVerification: () =>
    request<EmailVerificationRequestResponse>('/api/auth/verify/request', { method: 'POST' }),

  verifyEmail: (token: string) =>
    request<{ ok: boolean }>('/api/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  forgotPassword: (body: { email: string }) =>
    request<{ ok: boolean; message: string; devResetUrl?: string }>('/api/auth/password/forgot', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  resetPassword: (body: { token: string; password: string; confirmPassword: string }) =>
    request<{ ok: boolean; role: Role | null }>('/api/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateProfile: (body: {
    fullName: string
    phone?: string
    gender?: string
    age?: number
    dateOfBirth?: string
    bloodGroup?: string
    address?: string
  }) => request<MeResponse>('/api/profile', { method: 'PATCH', body: JSON.stringify(body) }),

  updateProfilePicture: (picture: string | null) =>
    request<MeResponse>('/api/profile/picture', {
      method: 'POST',
      body: JSON.stringify({ picture }),
    }),

  specialties: () => request<{ specialties: Specialty[] }>('/api/specialties'),

  hospitals: (
    params: {
      q?: string
      specialty?: string
      lat?: number
      lng?: number
      sort?: HospitalSort
    } = {},
  ) => request<{ hospitals: HospitalSummary[] }>(`/api/hospitals${query(params)}`),

  hospital: (id: string) => request<{ hospital: HospitalDetail }>(`/api/hospitals/${id}`),

  doctors: (params: { q?: string; specialty?: string; hospitalId?: string } = {}) =>
    request<{ doctors: DoctorSummary[] }>(`/api/doctors${query(params)}`),

  doctor: (id: string) => request<{ doctor: DoctorDetail }>(`/api/doctors/${id}`),

  slots: (id: string, from?: string, days = 7) =>
    request<{ from: string; days: SlotDay[]; doctor: DoctorDetail }>(
      `/api/doctors/${id}/slots${query({ from, days: String(days) })}`,
    ),

  bookingChallenge: () => request<BookingChallenge>('/api/booking/challenge'),

  book: (body: BookingPayload, idempotencyKey: string) =>
    request<{ appointment: AppointmentView }>('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
    }),

  appointments: () => request<{ appointments: AppointmentView[] }>('/api/appointments'),

  appointment: (id: string) => request<{ appointment: AppointmentView }>(`/api/appointments/${id}`),

  cancelAppointment: (id: string) =>
    request<{ appointment: AppointmentView }>(`/api/appointments/${id}/cancel`, { method: 'POST' }),

  rateAppointment: (id: string, rating: number) =>
    request<RatingResponse>(`/api/appointments/${id}/rating`, {
      method: 'POST',
      body: JSON.stringify({ rating }),
    }),

  doctorProfile: () =>
    request<{ doctor: DoctorSummary | null; claimable: DoctorSummary[] }>('/api/doctor/profile'),

  claimDoctor: (doctorId: string) =>
    request<{ doctor: DoctorSummary | null }>('/api/doctor/claim', {
      method: 'POST',
      body: JSON.stringify({ doctorId }),
    }),

  doctorQueue: (date?: string) =>
    request<DoctorQueueResponse>(`/api/doctor/queue${query({ date })}`),

  doctorSchedule: () => request<DoctorSchedule>('/api/doctor/availability'),

  saveDoctorSchedule: (availability: AvailabilityBlock[]) =>
    request<DoctorSchedule>('/api/doctor/availability', {
      method: 'PUT',
      body: JSON.stringify({ availability }),
    }),

  updateStatus: (id: string, action: 'check-in' | 'start' | 'complete' | 'no-show') =>
    request<{ appointment: AppointmentView }>(`/api/doctor/appointments/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),

  nextPatient: (date: string) =>
    request<{ appointment: AppointmentView }>('/api/doctor/queue/next', {
      method: 'POST',
      body: JSON.stringify({ date }),
    }),

  resetDemoQueue: (date?: string) =>
    request<{ ok: boolean }>(`/api/doctor/queue/reset-demo${query({ date })}`, {
      method: 'POST',
    }),

  doctorConsultation: (appointmentId: string) =>
    request<ConsultationRecordResponse>(`/api/doctor/appointments/${appointmentId}/consultation`),

  saveConsultation: (appointmentId: string, body: ConsultationPayload) =>
    request<ConsultationRecordResponse>(`/api/doctor/appointments/${appointmentId}/consultation`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  medicalRecords: () => request<{ consultations: ConsultationView[] }>('/api/consultations'),

  medicalRecord: (id: string) =>
    request<{ consultation: ConsultationView }>(`/api/consultations/${id}`),

  notifications: () => request<NotificationCenterResponse>('/api/notifications'),

  markNotificationRead: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${id}/read`, { method: 'POST' }),

  markAllNotificationsRead: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),
}
