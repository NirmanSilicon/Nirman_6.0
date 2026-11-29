import { and, asc, count, eq, inArray, isNull, ne, or, sql, type SQL } from 'drizzle-orm'

import type {
  DoctorDetail,
  DoctorSummary,
  HospitalDetail,
  HospitalSort,
  HospitalSummary,
  SlotDay,
  Specialty,
} from '../../../shared/api'
import { addDays, isSlotInPast, minutesToTime, timeToMinutes, weekdayOf } from '../../lib/dates'
import { distanceKm as haversineKm, type GeoPoint } from '../../lib/geo'
import type { Db } from '../client'
import { toDoctorSummary, toHospitalSummary } from '../mappers'
import { getDoctorRating, getDoctorRatings } from './ratings'
import {
  appointments,
  doctorAvailability,
  doctorProfiles,
  hospitalSpecialties,
  hospitals,
  specialties,
} from '../schema'

export async function listSpecialties(db: Db): Promise<Specialty[]> {
  return db
    .select({ id: specialties.id, name: specialties.name, description: specialties.description })
    .from(specialties)
    .orderBy(asc(specialties.name))
}

export async function listHospitals(
  db: Db,
  filters: { q?: string; specialtyId?: string; origin?: GeoPoint | null; sort?: HospitalSort } = {},
): Promise<HospitalSummary[]> {
  const conditions = []
  if (filters.q) {
    const term = `%${filters.q.trim().toLowerCase()}%`
    conditions.push(
      or(
        sql`lower(${hospitals.name}) like ${term}`,
        sql`lower(${hospitals.locality}) like ${term}`,
        sql`lower(${hospitals.city}) like ${term}`,
        sql`lower(${hospitals.addressLine}) like ${term}`,
        sql`${hospitals.pincode} like ${term}`,
      ),
    )
  }
  if (filters.specialtyId) {
    conditions.push(
      sql`exists (select 1 from hospital_specialties hs where hs.hospital_id = ${hospitals.id} and hs.specialty_id = ${filters.specialtyId})`,
    )
  }
  // A clinic left with only deactivated doctor profiles is not discoverable.
  conditions.push(
    sql`exists (select 1 from doctor_profiles dp where dp.hospital_id = ${hospitals.id} and dp.archived_at is null)`,
  )

  const rows = await db
    .select()
    .from(hospitals)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(hospitals.name))

  if (rows.length === 0) return []

  // Distances are computed in the Worker: SQLite trigonometry is not portable
  // across D1 versions, and the demo directory is small.
  const scored = rows.map((row) => ({
    row,
    distanceKm: filters.origin
      ? haversineKm(filters.origin, { lat: row.latitude, lng: row.longitude })
      : null,
  }))
  if (filters.origin && (filters.sort ?? 'distance') === 'distance') {
    scored.sort(
      (a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0) || a.row.name.localeCompare(b.row.name),
    )
  }

  const ids = rows.map((row) => row.id)

  const [links, counts] = await Promise.all([
    db
      .select({ hospitalId: hospitalSpecialties.hospitalId, name: specialties.name })
      .from(hospitalSpecialties)
      .innerJoin(specialties, eq(hospitalSpecialties.specialtyId, specialties.id))
      .where(inArray(hospitalSpecialties.hospitalId, ids))
      .orderBy(asc(specialties.name)),
    db
      .select({ hospitalId: doctorProfiles.hospitalId, n: count() })
      .from(doctorProfiles)
      .where(and(inArray(doctorProfiles.hospitalId, ids), isNull(doctorProfiles.archivedAt)))
      .groupBy(doctorProfiles.hospitalId),
  ])

  return scored.map(({ row, distanceKm }) =>
    toHospitalSummary(
      row,
      links.filter((link) => link.hospitalId === row.id).map((link) => link.name),
      counts.find((item) => item.hospitalId === row.id)?.n ?? 0,
      distanceKm === null ? null : Math.round(distanceKm * 10) / 10,
    ),
  )
}

export async function listDoctors(
  db: Db,
  filters: { hospitalId?: string; specialtyId?: string; q?: string } = {},
): Promise<DoctorSummary[]> {
  const conditions: SQL[] = [isNull(doctorProfiles.archivedAt)]
  if (filters.hospitalId) conditions.push(eq(doctorProfiles.hospitalId, filters.hospitalId))
  if (filters.specialtyId) conditions.push(eq(doctorProfiles.specialtyId, filters.specialtyId))
  if (filters.q) {
    const term = `%${filters.q.trim().toLowerCase()}%`
    conditions.push(
      or(
        sql`lower(${doctorProfiles.name}) like ${term}`,
        sql`lower(${doctorProfiles.specialization}) like ${term}`,
      )!,
    )
  }

  const rows = await db
    .select({ doctor: doctorProfiles, hospital: hospitals })
    .from(doctorProfiles)
    .innerJoin(hospitals, eq(doctorProfiles.hospitalId, hospitals.id))
    .where(and(...conditions))
    .orderBy(asc(doctorProfiles.name))

  const ratingMap = await getDoctorRatings(
    db,
    rows.map((row) => row.doctor.id),
  )
  return rows.map((row) => {
    const rating = ratingMap.get(row.doctor.id)
    return toDoctorSummary(row.doctor, row.hospital, rating?.average ?? null, rating?.count ?? 0)
  })
}

export async function getHospitalDetail(db: Db, id: string): Promise<HospitalDetail | null> {
  const row = await db.select().from(hospitals).where(eq(hospitals.id, id)).get()
  if (!row) return null

  const [links, doctors] = await Promise.all([
    db
      .select({ name: specialties.name })
      .from(hospitalSpecialties)
      .innerJoin(specialties, eq(hospitalSpecialties.specialtyId, specialties.id))
      .where(eq(hospitalSpecialties.hospitalId, id))
      .orderBy(asc(specialties.name)),
    listDoctors(db, { hospitalId: id }),
  ])
  if (doctors.length === 0) return null

  return {
    ...toHospitalSummary(
      row,
      links.map((link) => link.name),
      doctors.length,
    ),
    about: row.about,
    doctors,
  }
}

export async function getDoctorDetail(db: Db, id: string): Promise<DoctorDetail | null> {
  const row = await db
    .select({ doctor: doctorProfiles, hospital: hospitals })
    .from(doctorProfiles)
    .innerJoin(hospitals, eq(doctorProfiles.hospitalId, hospitals.id))
    .where(and(eq(doctorProfiles.id, id), isNull(doctorProfiles.archivedAt)))
    .get()
  if (!row) return null

  const availability = await db
    .select({
      weekday: doctorAvailability.weekday,
      startTime: doctorAvailability.startTime,
      endTime: doctorAvailability.endTime,
    })
    .from(doctorAvailability)
    .where(eq(doctorAvailability.doctorId, id))
    .orderBy(asc(doctorAvailability.weekday), asc(doctorAvailability.startTime))

  const rating = await getDoctorRating(db, id)

  return {
    ...toDoctorSummary(row.doctor, row.hospital, rating.average, rating.count),
    bio: row.doctor.bio,
    availability,
    hospital: {
      id: row.hospital.id,
      name: row.hospital.name,
      addressLine: row.hospital.addressLine,
      locality: row.hospital.locality,
      city: row.hospital.city,
      state: row.hospital.state,
      pincode: row.hospital.pincode,
      latitude: row.hospital.latitude,
      longitude: row.hospital.longitude,
      phone: row.hospital.phone,
    },
  }
}

/** Expands the doctor's weekly schedule into concrete slots for the next `days`. */
export async function getSlotDays(
  db: Db,
  doctorId: string,
  fromDate: string,
  days: number,
): Promise<SlotDay[] | null> {
  const doctor = await getDoctorDetail(db, doctorId)
  if (!doctor) return null

  const windowDays = Math.min(Math.max(days, 1), 14)
  const dates = Array.from({ length: windowDays }, (_, index) => addDays(fromDate, index))

  const taken = await db
    .select({ date: appointments.appointmentDate, time: appointments.slotTime })
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        inArray(appointments.appointmentDate, dates),
        eq(appointments.isDemo, false),
        ne(appointments.status, 'cancelled'),
      ),
    )
  const takenKeys = new Set(taken.map((row) => `${row.date}|${row.time}`))

  return dates.map((date) => {
    const weekday = weekdayOf(date)
    const blocks = doctor.availability.filter((block) => block.weekday === weekday)
    const times = new Set<string>()
    for (const block of blocks) {
      let cursor = timeToMinutes(block.startTime)
      const end = timeToMinutes(block.endTime)
      while (cursor + doctor.slotMinutes <= end) {
        times.add(minutesToTime(cursor))
        cursor += doctor.slotMinutes
      }
    }

    return {
      date,
      weekday,
      slots: [...times]
        .sort((a, b) => timeToMinutes(a) - timeToMinutes(b))
        .map((time) => ({
          time,
          available: !takenKeys.has(`${date}|${time}`) && !isSlotInPast(date, time),
        })),
    }
  })
}

/** True when `slotTime` is a real slot of the doctor's schedule for that date. */
export function slotBelongsToSchedule(
  doctor: DoctorDetail,
  date: string,
  slotTime: string,
): boolean {
  const weekday = weekdayOf(date)
  return doctor.availability
    .filter((block) => block.weekday === weekday)
    .some((block) => {
      const start = timeToMinutes(block.startTime)
      const end = timeToMinutes(block.endTime)
      const target = timeToMinutes(slotTime)
      return (
        target >= start &&
        target + doctor.slotMinutes <= end &&
        (target - start) % doctor.slotMinutes === 0
      )
    })
}
