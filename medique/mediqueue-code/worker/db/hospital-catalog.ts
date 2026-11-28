import type { Env } from '../env'

/**
 * Hospital and doctor catalogue for the patient directory.
 *
 * Every row is a real database record with a fixed id, so repeated seeding can
 * never create a duplicate. The two hospitals below with an exact supplied
 * Google Maps link also carry the coordinates from that link; the two without a
 * confirmed street location store only a city reference and are marked
 * `location_verified = 0`, so their record never presents an invented location.
 */
export const BLUEBELL_HOSPITAL_ID = 'demo-clinic-mediqueue'
export const BLUEBELL_NAME = 'Bluebell Multispeciality Hospital'

const UTKAL_MAPS_URL =
  'https://www.google.com/maps/dir//UTKAL+HOSPITAL,+Defence+Colony+Rd,+Niladri+Vihar,+Chandrasekharpur,+Bhubaneswar,+Odisha+751021/@20.3406197,85.8179029,15z/data=!4m8!4m7!1m0!1m5!1m1!1s0x3a190856d2434299:0x584e864fb095095d!2m2!1d85.8004278!2d20.3225785'

const APOLLO_MAPS_URL =
  'https://www.google.com/maps/dir//Apollo+Hospitals+Bhubaneswar+%7C+Hospital+in+Bhubaneswar,+Odisha,+plot+no+251,+Sainik+School+Rd,+Unit+15,+Gajapati+Nagar,+Bhubaneswar,+Odisha+751013/@20.3406197,85.8179029,15z/data=!4m8!4m7!1m0!1m5!1m1!1s0x3a19090e8bcb53ab:0xe496034aa2878d00!2m2!1d85.832169!2d20.3063554'

/** Bhubaneswar city reference. Used only for records with no verified street location. */
const CITY_REFERENCE = { latitude: 20.2961, longitude: 85.8245 }

interface CatalogDoctor {
  id: string
  name: string
  specialization: string
  specialtyId: string
  qualification: string
  experienceYears: number
  consultationFee: number
  roomNumber: string
  bio: string
  languages: string
}

interface CatalogHospital {
  id: string
  name: string
  tagline: string
  about: string
  addressLine: string
  locality: string
  city: string
  state: string
  pincode: string
  latitude: number
  longitude: number
  mapsUrl: string | null
  locationVerified: boolean
  doctors: CatalogDoctor[]
}

export const HOSPITAL_CATALOG: CatalogHospital[] = [
  {
    id: 'hospital-utkal',
    name: 'Utkal Hospital',
    tagline: 'Multi-speciality care in Chandrasekharpur',
    about:
      'Utkal Hospital brings together cardiology, dermatology and neurology specialists in Chandrasekharpur, with scheduled OPD appointments and a managed patient queue for shorter waits.',
    addressLine: 'Plot No. C/3, Defence Colony Road, Niladri Vihar',
    locality: 'Chandrasekharpur',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pincode: '751021',
    latitude: 20.3225785,
    longitude: 85.8004278,
    mapsUrl: UTKAL_MAPS_URL,
    locationVerified: true,
    doctors: [
      {
        id: 'doc-utkal-ritesh-mohanty',
        name: 'Dr. Ritesh Mohanty',
        specialization: 'Cardiologist',
        specialtyId: 'spec-cardiology',
        qualification: 'MBBS, MD (Medicine), DM (Cardiology)',
        experienceYears: 14,
        consultationFee: 700,
        roomNumber: 'OPD 101',
        bio: 'Focuses on preventive cardiology, hypertension and heart rhythm disorders, with an explanation-first consultation style.',
        languages: 'English, Hindi, Odia',
      },
      {
        id: 'doc-utkal-kavya-mishra',
        name: 'Dr. Kavya Mishra',
        specialization: 'Dermatologist',
        specialtyId: 'spec-dermatology',
        qualification: 'MBBS, MD (Dermatology)',
        experienceYears: 9,
        consultationFee: 500,
        roomNumber: 'OPD 102',
        bio: 'Treats acne, pigmentation, hair loss and chronic skin conditions with evidence-based care.',
        languages: 'English, Hindi, Odia',
      },
      {
        id: 'doc-utkal-saurabh-das',
        name: 'Dr. Saurabh Das',
        specialization: 'Neurologist',
        specialtyId: 'spec-neurology',
        qualification: 'MBBS, MD (Medicine), DM (Neurology)',
        experienceYears: 11,
        consultationFee: 650,
        roomNumber: 'OPD 103',
        bio: 'Evaluates headaches, epilepsy, stroke follow-up and nerve-related conditions.',
        languages: 'English, Odia',
      },
    ],
  },
  {
    id: 'hospital-apollo',
    name: 'Apollo Hospitals',
    tagline: 'Specialist care in Gajapati Nagar',
    about:
      'Apollo Hospitals in Gajapati Nagar offers gynaecology, orthopaedic and paediatric consultations, with appointment slots that let patients plan their visit and track their queue token.',
    addressLine: 'Plot No. 251, Sainik School Road, Unit 15',
    locality: 'Gajapati Nagar',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pincode: '751013',
    latitude: 20.3063554,
    longitude: 85.832169,
    mapsUrl: APOLLO_MAPS_URL,
    locationVerified: true,
    doctors: [
      {
        id: 'doc-apollo-meera-sharma',
        name: 'Dr. Meera Sharma',
        specialization: 'Gynecologist',
        specialtyId: 'spec-gynaecology',
        qualification: 'MBBS, MS (Obstetrics & Gynaecology)',
        experienceYears: 16,
        consultationFee: 750,
        roomNumber: 'OPD 201',
        bio: 'Supports women’s health across pregnancy care, menstrual health and postnatal recovery.',
        languages: 'English, Hindi',
      },
      {
        id: 'doc-apollo-arvind-kumar',
        name: 'Dr. Arvind Kumar',
        specialization: 'Orthopedic Specialist',
        specialtyId: 'spec-orthopaedics',
        qualification: 'MBBS, MS (Orthopaedics)',
        experienceYears: 13,
        consultationFee: 700,
        roomNumber: 'OPD 202',
        bio: 'Treats joint pain, sports injuries and fractures with a rehabilitation-first approach.',
        languages: 'English, Hindi',
      },
      {
        id: 'doc-apollo-nisha-patel',
        name: 'Dr. Nisha Patel',
        specialization: 'Pediatrician',
        specialtyId: 'spec-paediatrics',
        qualification: 'MBBS, MD (Paediatrics)',
        experienceYears: 10,
        consultationFee: 550,
        roomNumber: 'OPD 203',
        bio: 'Covers child growth, vaccinations, newborn care and common childhood illnesses.',
        languages: 'English, Hindi, Gujarati',
      },
    ],
  },
  {
    id: 'hospital-evergreen',
    name: 'Evergreen Multispeciality Hospital',
    tagline: 'Everyday and specialist care in Bhubaneswar',
    about:
      'Evergreen Multispeciality Hospital offers general medicine, cardiology and ENT consultations in Bhubaneswar, with OPD slots booked through MediQueue.',
    // The street address has not been verified yet, so only the city is shown.
    addressLine: '',
    locality: '',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pincode: '',
    ...CITY_REFERENCE,
    mapsUrl: null,
    locationVerified: false,
    doctors: [
      {
        id: 'doc-evergreen-aditya-rath',
        name: 'Dr. Aditya Rath',
        specialization: 'General Physician',
        specialtyId: 'spec-general-medicine',
        qualification: 'MBBS, MD (General Medicine)',
        experienceYears: 12,
        consultationFee: 450,
        roomNumber: 'OPD 1',
        bio: 'Handles fever, infections, diabetes and everyday health concerns for adults.',
        languages: 'English, Odia',
      },
      {
        id: 'doc-evergreen-priyanka-sahu',
        name: 'Dr. Priyanka Sahu',
        specialization: 'Cardiologist',
        specialtyId: 'spec-cardiology',
        qualification: 'MBBS, MD (Medicine), DM (Cardiology)',
        experienceYears: 8,
        consultationFee: 600,
        roomNumber: 'OPD 2',
        bio: 'Focuses on early heart risk assessment, cholesterol management and follow-up care.',
        languages: 'English, Hindi, Odia',
      },
      {
        id: 'doc-evergreen-rahul-verma',
        name: 'Dr. Rahul Verma',
        specialization: 'ENT Specialist',
        specialtyId: 'spec-ent',
        qualification: 'MBBS, MS (ENT)',
        experienceYears: 9,
        consultationFee: 500,
        roomNumber: 'OPD 3',
        bio: 'Treats ear, nose, throat and sinus complaints, including hearing and voice concerns.',
        languages: 'English, Hindi',
      },
    ],
  },
  {
    id: 'hospital-sanjeevani',
    name: 'Sanjeevani Advanced Care Hospital',
    tagline: 'Advanced specialist consultations in Bhubaneswar',
    about:
      'Sanjeevani Advanced Care Hospital provides dermatology, neurology and gynaecology consultations in Bhubaneswar, booked and tracked through MediQueue.',
    // The street address has not been verified yet, so only the city is shown.
    addressLine: '',
    locality: '',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pincode: '',
    ...CITY_REFERENCE,
    mapsUrl: null,
    locationVerified: false,
    doctors: [
      {
        id: 'doc-sanjeevani-sneha-patnaik',
        name: 'Dr. Sneha Patnaik',
        specialization: 'Dermatologist',
        specialtyId: 'spec-dermatology',
        qualification: 'MBBS, MD (Dermatology)',
        experienceYears: 7,
        consultationFee: 450,
        roomNumber: 'OPD 1',
        bio: 'Focuses on acne, eczema and hair health with practical, long-term skin care advice.',
        languages: 'English, Odia',
      },
      {
        id: 'doc-sanjeevani-vikram-singh',
        name: 'Dr. Vikram Singh',
        specialization: 'Neurologist',
        specialtyId: 'spec-neurology',
        qualification: 'MBBS, MD (Medicine), DM (Neurology)',
        experienceYears: 15,
        consultationFee: 700,
        roomNumber: 'OPD 2',
        bio: 'Handles headache, migraine, epilepsy and post-stroke care.',
        languages: 'English, Hindi',
      },
      {
        id: 'doc-sanjeevani-ananya-roy',
        name: 'Dr. Ananya Roy',
        specialization: 'Gynecologist',
        specialtyId: 'spec-gynaecology',
        qualification: 'MBBS, MS (Obstetrics & Gynaecology)',
        experienceYears: 11,
        consultationFee: 650,
        roomNumber: 'OPD 3',
        bio: 'Provides pregnancy care, adolescent health and menopause support.',
        languages: 'English, Bengali, Odia',
      },
    ],
  },
]

/**
 * Idempotent seed for the hospital catalogue: fixed ids, `ON CONFLICT DO
 * NOTHING` and keyed updates, so running it again changes nothing and never
 * duplicates a hospital, doctor or availability block.
 */
export async function ensureHospitalCatalog(env: Env): Promise<void> {
  const statements: D1PreparedStatement[] = []

  // Rename the existing clinic record in place. Its id, doctors, appointments
  // and history stay exactly as they are.
  statements.push(
    env.DB.prepare(
      `UPDATE hospitals
       SET name = ?,
           tagline = 'Comprehensive multi-speciality care in Bhubaneswar',
           about = 'Bluebell Multispeciality Hospital brings together experienced specialists across cardiology, neurology, dermatology, orthopaedics and child health, with scheduled OPD appointments and a managed patient queue.'
       WHERE id = ?`,
    ).bind(BLUEBELL_NAME, BLUEBELL_HOSPITAL_ID),
  )

  for (const hospital of HOSPITAL_CATALOG) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO hospitals (
           id, name, tagline, about, address_line, locality, city, state, pincode,
           latitude, longitude, phone, maps_url, location_verified, is_demo
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 1)
         ON CONFLICT(id) DO NOTHING`,
      ).bind(
        hospital.id,
        hospital.name,
        hospital.tagline,
        hospital.about,
        hospital.addressLine,
        hospital.locality,
        hospital.city,
        hospital.state,
        hospital.pincode,
        hospital.latitude,
        hospital.longitude,
        hospital.mapsUrl,
        hospital.locationVerified ? 1 : 0,
      ),
    )

    // Keep the verified link current without touching anything else.
    statements.push(
      env.DB.prepare(
        'UPDATE hospitals SET maps_url = ?, location_verified = ? WHERE id = ?',
      ).bind(hospital.mapsUrl, hospital.locationVerified ? 1 : 0, hospital.id),
    )

    for (const doctor of hospital.doctors) {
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
          hospital.id,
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

    for (const specialtyId of new Set(hospital.doctors.map((doctor) => doctor.specialtyId))) {
      statements.push(
        env.DB.prepare(
          `INSERT INTO hospital_specialties (hospital_id, specialty_id)
           VALUES (?, ?)
           ON CONFLICT DO NOTHING`,
        ).bind(hospital.id, specialtyId),
      )
    }
  }

  await env.DB.batch(statements)
}
