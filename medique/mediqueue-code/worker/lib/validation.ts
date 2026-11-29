import { z } from 'zod'

import { timeToMinutes, weekdayLabel } from './dates'

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a YYYY-MM-DD date')
const clockTime = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a 24-hour HH:MM time')

export const onboardingSchema = z.object({
  role: z.enum(['patient', 'doctor']),
  fullName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(20).optional(),
})

export const patientProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the patient name').max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,20}$/, 'Enter a valid phone number')
    .optional()
    .or(z.literal('')),
  gender: z.enum(['female', 'male', 'other', 'prefer_not_to_say']).optional().or(z.literal('')),
  age: z.number().int().min(0).max(120).optional().nullable(),
  dateOfBirth: isoDate.optional().or(z.literal('')),
  bloodGroup: z.string().trim().max(8).optional().or(z.literal('')),
  address: z.string().trim().max(200).optional().or(z.literal('')),
})

export const bookingSchema = z.object({
  doctorId: z.string().min(1).max(64),
  date: isoDate,
  slotTime: clockTime,
  patientName: z.string().trim().min(2, 'Enter the patient name').max(80),
  patientPhone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,20}$/, 'Enter a valid phone number')
    .optional()
    .or(z.literal('')),
  reason: z.string().trim().max(300).optional().or(z.literal('')),
  /** Server-issued, single-use handshake token for this booking attempt. */
  challengeToken: z.string().trim().max(128).optional().or(z.literal('')),
  /** Only required when the server asks for the visible human check. */
  challengeAnswer: z.string().trim().max(16).optional().or(z.literal('')),
  /** Honeypot: real browsers leave this empty. */
  website: z.string().max(200).optional().or(z.literal('')),
})

export const claimDoctorSchema = z.object({
  doctorId: z.string().min(1).max(64),
})

export const statusActionSchema = z.object({
  action: z.enum(['check-in', 'start', 'complete', 'no-show']),
})

export const queueNextSchema = z.object({
  date: isoDate,
})

export const ratingSchema = z.object({
  rating: z.number().int().min(1, 'Choose 1 to 5 stars').max(5, 'Choose 1 to 5 stars'),
})

export const emailVerificationSchema = z.object({
  token: z.string().trim().min(20, 'This verification link is not valid').max(200),
})

const availabilityBlockSchema = z.object({
  weekday: z.number().int().min(0, 'Weekday must be 0–6').max(6, 'Weekday must be 0–6'),
  startTime: clockTime,
  endTime: clockTime,
})

export const availabilitySchema = z
  .object({
    availability: z
      .array(availabilityBlockSchema)
      .max(21, 'Keep the weekly schedule to 21 blocks or fewer'),
  })
  .superRefine((value, ctx) => {
    const byDay = new Map<number, Array<{ index: number; start: number; end: number }>>()

    value.availability.forEach((block, index) => {
      const start = timeToMinutes(block.startTime)
      const end = timeToMinutes(block.endTime)
      if (start >= end) {
        ctx.addIssue({
          code: 'custom',
          path: ['availability', index, 'endTime'],
          message: 'The end time must be after the start time',
        })
        return
      }
      const day = byDay.get(block.weekday) ?? []
      day.push({ index, start, end })
      byDay.set(block.weekday, day)
    })

    for (const [weekday, blocks] of byDay) {
      blocks.sort((a, b) => a.start - b.start)
      for (let i = 1; i < blocks.length; i += 1) {
        const previous = blocks[i - 1]!
        const current = blocks[i]!
        if (current.start < previous.end) {
          ctx.addIssue({
            code: 'custom',
            path: ['availability', current.index, 'startTime'],
            message: `Blocks on ${weekdayLabel(weekday)} overlap`,
          })
        }
      }
    }
  })

const consultationText = (max: number) => z.string().trim().max(max).optional().or(z.literal(''))

const prescribedMedicineSchema = z.object({
  name: z.string().trim().min(1, 'Enter the medicine name').max(120),
  dosage: consultationText(80),
  frequency: consultationText(80),
  duration: consultationText(80),
  instructions: consultationText(160),
})

/** The doctor's own notes and medicines; the server never fills these in. */
export const consultationSchema = z.object({
  chiefComplaint: consultationText(1000),
  clinicalObservations: consultationText(1000),
  diagnosis: consultationText(1000),
  treatmentAdvice: consultationText(1000),
  additionalNotes: consultationText(1000),
  medicines: z
    .array(prescribedMedicineSchema)
    .max(20, 'A prescription can hold 20 medicines')
    .default([]),
})

export const devSessionSchema = z.object({
  role: z.enum(['patient', 'doctor']),
})

export const profilePictureSchema = z.object({
  /** A data URL (image/jpeg, png or webp) or null/empty to remove the picture. */
  picture: z.string().max(3_000_000).nullable().optional(),
})

const emailSchema = z
  .string()
  .trim()
  .max(120, 'Use an email address of 120 characters or fewer')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address')

const passwordSchema = z.string().min(8, 'Use at least 8 characters').max(72, 'Use 72 characters or fewer')

const registrationBase = {
  fullName: z.string().trim().min(2, 'Enter your full name').max(80),
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,20}$/, 'Enter a valid phone number')
    .optional()
    .or(z.literal('')),
}

function passwordsMatch(
  value: { password: string; confirmPassword: string },
  ctx: z.RefinementCtx,
): void {
  if (value.password !== value.confirmPassword) {
    ctx.addIssue({
      code: 'custom',
      path: ['confirmPassword'],
      message: 'The passwords do not match',
    })
  }
}

export const patientRegistrationSchema = z
  .object({
    ...registrationBase,
    age: z.number().int().min(0, 'Enter a valid age').max(120, 'Enter a valid age').optional(),
    gender: z.enum(['female', 'male', 'other', 'prefer_not_to_say']).optional(),
  })
  .superRefine(passwordsMatch)

export const doctorRegistrationSchema = z
  .object({
    ...registrationBase,
    specialtyId: z.string().min(1, 'Choose a specialization').max(64),
    qualification: z.string().trim().min(2, 'Enter your qualification').max(120),
    experienceYears: z.number().int().min(0, 'Enter 0–70 years').max(70, 'Enter 0–70 years'),
    consultationFee: z.number().int().min(0, 'Enter a fee of 0 or more').max(100000),
    clinicName: z.string().trim().min(2, 'Enter the hospital or clinic name').max(120),
    clinicAddress: z.string().trim().min(5, 'Enter the clinic address').max(200),
    picture: z.string().trim().url('Enter a full https image URL').max(300).optional().or(z.literal('')),
  })
  .superRefine(passwordsMatch)

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password').max(72),
  /** The login screen the visitor chose; the server refuses a role mismatch. */
  role: z.enum(['patient', 'doctor']).optional(),
})

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20, 'This reset link is incomplete').max(200),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .superRefine((value, ctx) => {
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'The passwords do not match',
      })
    }
  })
