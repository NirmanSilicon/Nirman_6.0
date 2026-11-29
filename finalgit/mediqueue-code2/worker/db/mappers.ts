import type { DoctorSummary, HospitalSummary } from '../../shared/api'
import type { DoctorRow, HospitalRow } from './schema'

export function toDoctorSummary(
  doctor: DoctorRow,
  hospital: HospitalRow,
  ratingAverage: number | null = null,
  ratingCount = 0,
): DoctorSummary {
  return {
    id: doctor.id,
    name: doctor.name,
    specialization: doctor.specialization,
    qualification: doctor.qualification,
    experienceYears: doctor.experienceYears,
    consultationFee: doctor.consultationFee,
    phone: doctor.phone,
    picture: doctor.picture,
    roomNumber: doctor.roomNumber,
    languages: doctor.languages,
    slotMinutes: doctor.slotMinutes,
    isDemo: doctor.isDemo,
    hospitalId: hospital.id,
    hospitalName: hospital.name,
    hospitalLocality: hospital.locality,
    hospitalCity: hospital.city,
    ratingAverage,
    ratingCount,
  }
}

export function toHospitalSummary(
  hospital: HospitalRow,
  specialties: string[],
  doctorCount: number,
  distanceKm: number | null = null,
): HospitalSummary {
  return {
    id: hospital.id,
    name: hospital.name,
    tagline: hospital.tagline,
    addressLine: hospital.addressLine,
    locality: hospital.locality,
    city: hospital.city,
    state: hospital.state,
    pincode: hospital.pincode,
    latitude: hospital.latitude,
    longitude: hospital.longitude,
    phone: hospital.phone,
    mapsUrl: hospital.mapsUrl,
    locationVerified: hospital.locationVerified,
    isDemo: hospital.isDemo,
    specialties,
    doctorCount,
    distanceKm,
  }
}

export function unixNow(): number {
  return Math.floor(Date.now() / 1000)
}
