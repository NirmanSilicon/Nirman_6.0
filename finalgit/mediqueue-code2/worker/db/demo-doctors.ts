import type { Env } from '../env'

/**
 * Five fictional doctors shown in the patient directory for the MediQueue
 * showcase. They are real rows in `doctor_profiles` with `is_demo = 1`, no
 * `user_id` and therefore no authentication account. They can be searched,
 * filtered, opened and booked like any profile, and the UI labels them as demo
 * profiles.
 */
export const DEMO_HOSPITAL = {
  id: 'demo-clinic-mediqueue',
  name: 'Bluebell Multispeciality Hospital',
  tagline: 'Comprehensive multi-speciality care in Bhubaneswar',
  about:
    'Bluebell Multispeciality Hospital brings together experienced specialists across cardiology, neurology, dermatology, orthopaedics and child health, with scheduled OPD appointments and a managed patient queue.',
  addressLine: 'Plot 12, Jaydev Vihar',
  locality: 'Bhubaneswar',
  city: 'Bhubaneswar',
  state: 'Odisha',
  pincode: '751013',
  latitude: 20.2961,
  longitude: 85.8245,
  phone: '+91 90000 12345',
} as const

export const DEMO_DOCTORS = [
  {
    id: 'doc-demo-priya-sharma',
    name: 'Dr. Priya Sharma',
    specialization: 'Cardiologist',
    specialtyId: 'spec-cardiology',
    qualification: 'MBBS, MD, DM (Cardiology)',
    experienceYears: 12,
    consultationFee: 700,
    roomNumber: 'OPD 1',
    bio: 'Sample cardiology profile for the MediQueue demonstration. Focuses on preventive heart care, hypertension and rhythm disorders.',
    languages: 'English, Hindi',
  },
  {
    id: 'doc-demo-rahul-mehta',
    name: 'Dr. Rahul Mehta',
    specialization: 'Neurologist',
    specialtyId: 'spec-neurology',
    qualification: 'MBBS, MD, DM (Neurology)',
    experienceYears: 10,
    consultationFee: 600,
    roomNumber: 'OPD 2',
    bio: 'Sample neurology profile for the MediQueue demonstration. Focuses on headaches, epilepsy and stroke follow-up.',
    languages: 'English, Hindi, Gujarati',
  },
  {
    id: 'doc-demo-sneha-das',
    name: 'Dr. Sneha Das',
    specialization: 'Dermatologist',
    specialtyId: 'spec-dermatology',
    qualification: 'MBBS, MD (Dermatology)',
    experienceYears: 8,
    consultationFee: 500,
    roomNumber: 'OPD 3',
    bio: 'Sample dermatology profile for the MediQueue demonstration. Focuses on acne, pigmentation and hair loss.',
    languages: 'English, Bengali, Odia',
  },
  {
    id: 'doc-demo-arjun-verma',
    name: 'Dr. Arjun Verma',
    specialization: 'Orthopedic Surgeon',
    specialtyId: 'spec-orthopaedics',
    qualification: 'MBBS, MS (Orthopaedics)',
    experienceYears: 15,
    consultationFee: 800,
    roomNumber: 'OPD 4',
    bio: 'Sample orthopaedic profile for the MediQueue demonstration. Focuses on joint pain, sports injuries and fracture rehabilitation.',
    languages: 'English, Hindi',
  },
  {
    id: 'doc-demo-neha-kapoor',
    name: 'Dr. Neha Kapoor',
    specialization: 'Pediatrician',
    specialtyId: 'spec-paediatrics',
    qualification: 'MBBS, MD (Paediatrics)',
    experienceYears: 9,
    consultationFee: 450,
    roomNumber: 'OPD 5',
    bio: 'Sample paediatric profile for the MediQueue demonstration. Focuses on child growth, vaccinations and newborn care.',
    languages: 'English, Hindi, Punjabi',
  },
] as const

/**
 * Idempotent catalogue seed: fixed ids plus `ON CONFLICT DO NOTHING`, so
 * re-running it (or two isolates racing) can never duplicate a demo profile.
 */
export async function ensureDemoDoctors(env: Env): Promise<void> {
  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO hospitals (
         id, name, tagline, about, address_line, locality, city, state, pincode,
         latitude, longitude, phone, is_demo
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
       ON CONFLICT(id) DO NOTHING`,
    ).bind(
      DEMO_HOSPITAL.id,
      DEMO_HOSPITAL.name,
      DEMO_HOSPITAL.tagline,
      DEMO_HOSPITAL.about,
      DEMO_HOSPITAL.addressLine,
      DEMO_HOSPITAL.locality,
      DEMO_HOSPITAL.city,
      DEMO_HOSPITAL.state,
      DEMO_HOSPITAL.pincode,
      DEMO_HOSPITAL.latitude,
      DEMO_HOSPITAL.longitude,
      DEMO_HOSPITAL.phone,
    ),
  ]

  for (const doctor of DEMO_DOCTORS) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO doctor_profiles (
           id, user_id, hospital_id, specialty_id, name, specialization,
           qualification, experience_years, consultation_fee, phone, picture,
           bio, languages, room_number, slot_minutes, is_demo
         )
         VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, 15, 1)
         ON CONFLICT(id) DO NOTHING`,
      ).bind(
        doctor.id,
        DEMO_HOSPITAL.id,
        doctor.specialtyId,
        doctor.name,
        doctor.specialization,
        doctor.qualification,
        doctor.experienceYears,
        doctor.consultationFee,
        doctor.bio,
        doctor.languages,
        doctor.roomNumber,
      ),
    )

    // Monday to Saturday, morning and evening OPD blocks.
    for (let weekday = 1; weekday <= 6; weekday += 1) {
      for (const [startTime, endTime] of [
        ['09:00', '13:00'],
        ['17:00', '20:00'],
      ]) {
        statements.push(
          env.DB.prepare(
            `INSERT INTO doctor_availability (id, doctor_id, weekday, start_time, end_time)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT DO NOTHING`,
          ).bind(crypto.randomUUID(), doctor.id, weekday, startTime, endTime),
        )
      }
    }
  }

  for (const specialtyId of new Set(DEMO_DOCTORS.map((doctor) => doctor.specialtyId))) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO hospital_specialties (hospital_id, specialty_id)
         VALUES (?, ?)
         ON CONFLICT DO NOTHING`,
      ).bind(DEMO_HOSPITAL.id, specialtyId),
    )
  }

  await env.DB.batch(statements)
}
