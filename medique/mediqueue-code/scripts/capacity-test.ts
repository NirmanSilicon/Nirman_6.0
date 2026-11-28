/**
 * Deterministic N+1 capacity check.
 *
 * Creates a doctor with exactly 100 five-minute slots, verifies 101 patients,
 * then fires 101 simultaneous bookings: one per slot plus one extra racing for
 * an already-chosen slot. Every request uses a different x-forwarded-for value
 * so the source-level caps do not interfere with the capacity assertion.
 *
 * Run with: bun scripts/capacity-test.ts
 */
import { execFileSync } from 'node:child_process'

const API = process.env.API_BASE ?? 'http://127.0.0.1:8787'
const ORIGIN = process.env.API_ORIGIN ?? 'http://127.0.0.1:8787'
const RUN = Date.now().toString(36)

interface Me {
  user: { sub: string; email: string; emailVerified: boolean }
  doctor: { id: string } | null
}

interface SlotsResponse {
  days: { date: string; slots: { time: string; available: boolean }[] }[]
}

class Session {
  cookie = ''
  ip: string

  constructor(ip: string) {
    this.ip = ip
  }

  async call<T>(path: string, init: RequestInit = {}): Promise<{ status: number; body: T }> {
    const response = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        Origin: ORIGIN,
        'x-forwarded-for': this.ip,
        ...(this.cookie ? { cookie: this.cookie } : {}),
        ...(init.headers ?? {}),
      },
    })
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) this.cookie = setCookie.split(';')[0] ?? ''
    const text = await response.text()
    let body: unknown = null
    try {
      body = text ? JSON.parse(text) : null
    } catch {
      body = text
    }
    return { status: response.status, body: body as T }
  }
}

function runSql(sql: string): string {
  return execFileSync(
    'bunx',
    [
      'wrangler',
      'd1',
      'execute',
      'mediqueue',
      '--local',
      '--config',
      'wrangler.local.jsonc',
      '--json',
      '--command',
      sql,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  )
}

function istParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(date)
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return { ymd: `${get('year')}-${get('month')}-${get('day')}`, weekday }
}

/** Next occurrence of a weekday (1=Mon) at least one day ahead, in IST. */
function nextWeekday(target: number): { date: string; weekday: number } {
  for (let add = 1; add <= 8; add += 1) {
    const candidate = new Date(Date.now() + add * 86_400_000)
    const info = istParts(candidate)
    if (info.weekday === target) return { date: info.ymd, weekday: target }
  }
  throw new Error('Could not find the target weekday')
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`ASSERTION FAILED: ${message}`)
}

async function main() {
  const specialties = await fetch(`${API}/api/specialties`).then(
    (response) => response.json() as Promise<{ specialties: { id: string }[] }>,
  )
  const specialtyId = specialties.specialties[0]?.id
  assert(specialtyId, 'no specialty is seeded')

  const target = nextWeekday(1)
  const doctorSession = new Session(`10.${Math.floor(Math.random() * 200) + 1}.0.1`)
  const doctorEmail = `capacity.doc.${RUN}@example.com`
  const doctor = await doctorSession.call<Me>('/api/auth/register/doctor', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Capacity Test Doctor',
      email: doctorEmail,
      password: 'CapacityDoctor!2026',
      confirmPassword: 'CapacityDoctor!2026',
      phone: '9000010000',
      specialtyId,
      qualification: 'MBBS, Capacity Test',
      experienceYears: 5,
      consultationFee: 0,
      clinicName: `Capacity Clinic ${RUN}`,
      clinicAddress: 'Capacity test address, Bhubaneswar',
    }),
  })
  assert(doctor.status === 200 || doctor.status === 201, `doctor registration failed: ${doctor.status}`)
  assert(doctor.body.doctor, 'doctor profile missing from registration response')
  const doctorId = doctor.body.doctor.id

  // Exactly one 500-minute block at five minutes per slot = 100 slots.
  runSql(
    `UPDATE doctor_profiles SET slot_minutes = 5 WHERE id = '${doctorId}';
     DELETE FROM doctor_availability WHERE doctor_id = '${doctorId}';
     INSERT INTO doctor_availability (id, doctor_id, weekday, start_time, end_time)
     VALUES ('cap-${RUN}', '${doctorId}', ${target.weekday}, '08:00', '16:20');`,
  )

  const slotsResponse = await fetch(
    `${API}/api/doctors/${doctorId}/slots?from=${target.date}&days=1`,
  ).then((response) => response.json() as Promise<SlotsResponse>)
  const day = slotsResponse.days[0]
  assert(day?.date === target.date, `expected slots on ${target.date}, got ${day?.date}`)
  const slots = day.slots.map((slot) => slot.time)
  assert(slots.length === 100, `expected 100 generated slots, got ${slots.length}`)

  console.log(`Doctor ${doctorId} has ${slots.length} slots on ${target.date}`)

  const PATIENTS = 101
  const patients: { session: Session; email: string }[] = []
  let registered = 0

  async function createPatient(index: number) {
    const session = new Session(`10.${Math.floor(index / 200) + 1}.${(index % 200) + 1}.${(index % 250) + 1}`)
    const email = `capacity.${RUN}.${index}@example.com`
    const registration = await session.call<Me>('/api/auth/register/patient', {
      method: 'POST',
      body: JSON.stringify({
        fullName: `Capacity Patient ${index}`,
        email,
        password: 'CapacityPatient!2026',
        confirmPassword: 'CapacityPatient!2026',
        phone: `90000${String(index).padStart(5, '0')}`.slice(0, 10),
      }),
    })
    assert(
      registration.status === 200 || registration.status === 201,
      `patient ${index} registration failed: ${registration.status}`,
    )
    assert(registration.body.user.emailVerified === false, `patient ${index} started verified`)

    const request = await session.call<{ devVerifyUrl?: string }>('/api/auth/verify/request', {
      method: 'POST',
    })
    assert(request.status === 200 && request.body.devVerifyUrl, `verification request ${index} failed`)
    const token = new URL(request.body.devVerifyUrl).searchParams.get('token')
    assert(token, `patient ${index} verification token missing`)

    const verified = await session.call<{ ok: boolean }>('/api/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
    assert(verified.status === 200, `patient ${index} verification failed: ${verified.status}`)

    const me = await session.call<Me>('/api/me')
    assert(me.body.user.emailVerified === true, `patient ${index} is still unverified`)

    patients.push({ session, email })
    registered += 1
    if (registered % 20 === 0) console.log(`verified ${registered}/${PATIENTS} patients`)
  }

  // Small batches keep the local worker responsive while still exercising
  // concurrent database writes.
  for (let start = 0; start < PATIENTS; start += 10) {
    await Promise.all(
      Array.from({ length: Math.min(10, PATIENTS - start) }, (_, offset) =>
        createPatient(start + offset),
      ),
    )
  }
  assert(patients.length === PATIENTS, `expected ${PATIENTS} patients, got ${patients.length}`)

  const challenges = await Promise.all(
    patients.map((patient) => patient.session.call<{ token: string }>('/api/booking/challenge')),
  )
  for (const [index, challenge] of challenges.entries()) {
    assert(challenge.status === 200, `challenge ${index} failed: ${challenge.status}`)
    assert(challenge.body.token, `challenge ${index} had no token`)
  }

  console.log('Firing 101 concurrent booking requests…')
  const started = performance.now()
  const results = await Promise.all(
    patients.map((patient, index) => {
      // The 101st patient races for slot 50, which is also requested by patient 50.
      const slot = slots[index] ?? slots[50]
      assert(slot, 'missing slot for booking')
      return patient.session.call<{ appointment?: { tokenNo: number; slotTime: string } }>(
        '/api/appointments',
        {
          method: 'POST',
          headers: { 'Idempotency-Key': `capacity-${RUN}-${index}` },
          body: JSON.stringify({
            doctorId,
            date: target.date,
            slotTime: slot,
            patientName: `Capacity Patient ${index}`,
            challengeToken: challenges[index]?.body.token,
          }),
        },
      )
    }),
  )
  const elapsed = Math.round(performance.now() - started)

  const succeeded = (status: number) => status === 200 || status === 201
  const confirmed = results.filter((result) => succeeded(result.status))
  const rejected = results.filter((result) => !succeeded(result.status))
  const tokens = confirmed.map((result) => result.body.appointment?.tokenNo)

  assert(confirmed.length === 100, `expected exactly 100 confirmed, got ${confirmed.length}`)
  assert(rejected.length === 1, `expected exactly 1 rejected, got ${rejected.length}`)
  assert(rejected[0]?.status === 409, `expected rejected status 409, got ${rejected[0]?.status}`)
  const rejectionCode = (rejected[0]?.body as { error?: { code?: string } })?.error?.code
  assert(
    rejectionCode === 'slot_taken' || rejectionCode === 'capacity_full',
    `expected slot_taken or capacity_full, got ${rejectionCode}`,
  )
  assert(new Set(tokens).size === 100, `expected 100 unique tokens, got ${new Set(tokens).size}`)

  const dbResult = JSON.parse(
    runSql(
      `SELECT COUNT(*) AS n, COUNT(DISTINCT token_no) AS tokens, COUNT(DISTINCT slot_time) AS slots
         FROM appointments
        WHERE doctor_id = '${doctorId}' AND appointment_date = '${target.date}'
          AND status <> 'cancelled' AND is_demo = 0;`,
    ),
  ) as { results?: { results?: { n: number; tokens: number; slots: number }[] }[] }[]
  const row = (dbResult as unknown as { results: { n: number; tokens: number; slots: number }[] }[])[0]
    ?.results?.[0]
  assert(row?.n === 100, `database has ${row?.n} appointments, expected 100`)
  assert(row.tokens === 100, `database has ${row.tokens} tokens, expected 100`)
  assert(row.slots === 100, `database has ${row.slots} occupied slots, expected 100`)

  console.log('')
  console.log('RESULT')
  console.log(`  slots offered:      100`)
  console.log(`  concurrent requests: ${results.length}`)
  console.log(`  confirmed:          ${confirmed.length}`)
  console.log(`  rejected:           ${rejected.length} (${(rejected[0]?.body as { error?: { code?: string } })?.error?.code})`)
  console.log(`  unique tokens:      ${new Set(tokens).size}`)
  console.log(`  DB appointments:    ${row.n}`)
  console.log(`  DB unique slots:    ${row.slots}`)
  console.log(`  elapsed:            ${elapsed} ms`)
  console.log(`  doctor:             ${doctorId}`)
  console.log(`  date:               ${target.date}`)

  // Phase 2: the same doctor, a second day, and 13 verified accounts sharing
  // one source. The source allowance is 12 attempts per minute, so exactly one
  // must be turned away even though every account is legitimate and verified.
  const tuesday = nextWeekday(2)
  runSql(
    `INSERT INTO doctor_availability (id, doctor_id, weekday, start_time, end_time)
     VALUES ('cap-src-${RUN}', '${doctorId}', ${tuesday.weekday}, '08:00', '16:20');`,
  )
  const tuesdaySlots = await fetch(
    `${API}/api/doctors/${doctorId}/slots?from=${tuesday.date}&days=1`,
  ).then((response) => response.json() as Promise<SlotsResponse>)
  const tuesdayDay = tuesdaySlots.days[0]
  assert(tuesdayDay?.date === tuesday.date, `expected slots on ${tuesday.date}`)
  assert(tuesdayDay.slots.length === 100, `expected 100 Tuesday slots`)

  const sharedSource = `198.51.100.${(Date.now() % 200) + 1}`
  const farm = patients.slice(0, 13)
  for (const patient of farm) patient.session.ip = sharedSource

  const farmChallenges = await Promise.all(
    farm.map((patient) => patient.session.call<{ token: string }>('/api/booking/challenge')),
  )
  for (const [index, challenge] of farmChallenges.entries()) {
    assert(challenge.status === 200, `farm challenge ${index} failed: ${challenge.status}`)
  }

  const farmResults = await Promise.all(
    farm.map((patient, index) =>
      patient.session.call<{ appointment?: { tokenNo: number } }>('/api/appointments', {
        method: 'POST',
        headers: { 'Idempotency-Key': `source-${RUN}-${index}` },
        body: JSON.stringify({
          doctorId,
          date: tuesday.date,
          slotTime: tuesdayDay.slots[index]?.time,
          patientName: `Capacity Patient ${index}`,
          challengeToken: farmChallenges[index]?.body.token,
        }),
      }),
    ),
  )
  const farmConfirmed = farmResults.filter((result) => succeeded(result.status))
  const farmRejected = farmResults.filter((result) => !succeeded(result.status))
  assert(farmConfirmed.length === 12, `expected 12 source-limited bookings, got ${farmConfirmed.length}`)
  assert(farmRejected.length === 1, `expected 1 source rejection, got ${farmRejected.length}`)
  assert(farmRejected[0]?.status === 429, `expected source rejection 429, got ${farmRejected[0]?.status}`)
  assert(
    (farmRejected[0]?.body as { error?: { code?: string } })?.error?.code === 'source_rate_limited',
    `expected source_rate_limited, got ${(farmRejected[0]?.body as { error?: { code?: string } })?.error?.code}`,
  )

  console.log('')
  console.log('SOURCE CAP (13 verified accounts, one IP)')
  console.log(`  confirmed:  ${farmConfirmed.length}`)
  console.log(`  rejected:   ${farmRejected.length} (source_rate_limited)`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
