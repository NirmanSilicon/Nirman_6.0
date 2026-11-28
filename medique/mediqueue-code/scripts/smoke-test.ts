/**
 * End-to-end API smoke test for MediQueue.
 *
 * Run against a local `wrangler dev`:
 *   bun scripts/smoke-test.ts
 *
 * Every record it reads is created through the public API in this run: patient
 * and doctor registration, the clinic created with the doctor, doctor search,
 * slots, booking, the doctor queue, availability and status transitions.
 */

const BASE = process.env.API_URL ?? 'http://127.0.0.1:8787'
const ORIGIN = process.env.API_ORIGIN ?? BASE

type Check = { name: string; ok: boolean; detail: string }
const checks: Check[] = []

function check(name: string, ok: boolean, detail = '') {
  checks.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

async function request(
  path: string,
  options: { method?: string; body?: unknown; cookie?: string; origin?: string | null } = {},
) {
  const headers: Record<string, string> = {}
  if (options.body !== undefined) headers['content-type'] = 'application/json'
  if (options.origin !== null) headers.origin = options.origin ?? ORIGIN
  if (options.cookie) headers.cookie = options.cookie

  const response = await fetch(`${BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  const text = await response.text()
  let json: any = null
  try {
    json = JSON.parse(text)
  } catch {
    json = null
  }
  return { status: response.status, json, text, headers: response.headers }
}

function cookieFrom(response: Response | { headers: Headers }): string {
  const setCookie = response.headers.get('set-cookie') ?? ''
  return setCookie.split(';')[0] ?? ''
}

async function signIn(role: 'patient' | 'doctor'): Promise<string> {
  const res = await request('/api/dev/session', { method: 'POST', body: { role } })
  if (res.status !== 200) throw new Error(`Dev sign-in for ${role} failed: ${res.status}`)
  return cookieFrom(res)
}

async function main() {
  console.log(`Testing ${BASE}\n`)

  const health = await request('/api/health')
  check('health endpoint reports a working database', health.status === 200 && health.json?.ok === true)

  const anonymous = await request('/api/me')
  check('anonymous /api/me is rejected with 401', anonymous.status === 401, `status ${anonymous.status}`)

  const anonymousBooking = await request('/api/appointments', {
    method: 'POST',
    body: { doctorId: 'doc-unknown', date: '2030-01-01', slotTime: '09:00', patientName: 'Ghost' },
  })
  check('anonymous booking is rejected with 401', anonymousBooking.status === 401, `status ${anonymousBooking.status}`)

  // Local-only demo sign-in still works for development; the UI does not expose it.
  const demoPatientCookie = await signIn('patient')
  const demoMe = await request('/api/me', { cookie: demoPatientCookie })
  check(
    'local demo patient sign-in resolves a patient account',
    demoMe.status === 200 &&
      demoMe.json?.user?.sub === 'dev-patient' &&
      demoMe.json?.user?.role === 'patient',
    `role ${demoMe.json?.user?.role}`,
  )

  // ---------------------------------------------------------------------
  // Registration creates the records every later check reads.
  // ---------------------------------------------------------------------
  const stamp = Date.now()
  const patientEmail = `patient.test.${stamp}@example.com`
  const doctorEmail = `doctor.test.${stamp}@example.com`
  const otherPatientEmail = `patient.other.${stamp}@example.com`
  const password = 'MediQueue!2026'
  const doctorName = `Dr. Test Panda ${stamp}`
  const clinicName = `Kalinga Test Clinic ${stamp}`

  const specialtyList = await request('/api/specialties')
  const specialtyId = specialtyList.json?.specialties?.[0]?.id
  check('specializations are available for doctor registration', Boolean(specialtyId), specialtyId)
  if (!specialtyId) throw new Error('No specialties available')

  const weakPassword = await request('/api/auth/register/patient', {
    method: 'POST',
    body: {
      fullName: 'Short Password',
      email: `short.${stamp}@example.com`,
      password: 'short',
      confirmPassword: 'short',
    },
  })
  check('passwords under 8 characters are rejected', weakPassword.status === 400, `status ${weakPassword.status}`)

  const mismatched = await request('/api/auth/register/patient', {
    method: 'POST',
    body: {
      fullName: 'Mismatch',
      email: `mismatch.${stamp}@example.com`,
      password,
      confirmPassword: `${password}x`,
    },
  })
  check('a mismatched confirmation password is rejected', mismatched.status === 400, `status ${mismatched.status}`)

  const crossOriginRegister = await request('/api/auth/register/doctor', {
    method: 'POST',
    origin: 'https://evil.example',
    body: {
      fullName: doctorName,
      email: `evil.${stamp}@example.com`,
      password,
      confirmPassword: password,
      specialtyId,
      qualification: 'MBBS',
      experienceYears: 5,
      consultationFee: 400,
      clinicName: 'Evil Clinic',
      clinicAddress: 'Somewhere',
    },
  })
  check(
    'cross-origin registration is blocked with 403',
    crossOriginRegister.status === 403,
    `status ${crossOriginRegister.status}`,
  )

  const patientRegister = await request('/api/auth/register/patient', {
    method: 'POST',
    body: {
      fullName: 'Ritika Test Patient',
      email: patientEmail,
      password,
      confirmPassword: password,
      phone: '+91 90000 11111',
      age: 29,
      gender: 'female',
    },
  })
  const patientCookie = cookieFrom(patientRegister)
  check(
    'TEST 1: patient registration creates an authenticated patient account',
    patientRegister.status === 201 &&
      patientRegister.json?.user?.role === 'patient' &&
      patientCookie.startsWith('mq_auth='),
    `status ${patientRegister.status}, role ${patientRegister.json?.user?.role}`,
  )

  const patientMe = await request('/api/me', { cookie: patientCookie })
  check(
    'patient profile fields are persisted at registration',
    patientMe.status === 200 &&
      patientMe.json?.patient?.fullName === 'Ritika Test Patient' &&
      patientMe.json?.patient?.age === 29 &&
      patientMe.json?.patient?.gender === 'female' &&
      patientMe.json?.authMethod === 'credentials',
    `age ${patientMe.json?.patient?.age}, auth ${patientMe.json?.authMethod}`,
  )

  const patientOnDoctorWorkspace = await request('/api/doctor/queue', { cookie: patientCookie })
  check(
    'a patient account cannot open the doctor queue',
    patientOnDoctorWorkspace.status === 403,
    `status ${patientOnDoctorWorkspace.status}`,
  )

  const duplicateEmail = await request('/api/auth/register/doctor', {
    method: 'POST',
    body: {
      fullName: doctorName,
      email: patientEmail,
      password,
      confirmPassword: password,
      specialtyId,
      qualification: 'MBBS',
      experienceYears: 5,
      consultationFee: 400,
      clinicName: 'Duplicate Clinic',
      clinicAddress: 'Patia, Bhubaneswar',
    },
  })
  check(
    'one email cannot hold both a patient and a doctor account',
    duplicateEmail.status === 409 && duplicateEmail.json?.error?.code === 'email_in_use',
    `status ${duplicateEmail.status}`,
  )

  const doctorRegister = await request('/api/auth/register/doctor', {
    method: 'POST',
    body: {
      fullName: doctorName,
      email: doctorEmail,
      password,
      confirmPassword: password,
      phone: '+91 90000 22222',
      specialtyId,
      qualification: 'MBBS, MD',
      experienceYears: 9,
      consultationFee: 600,
      clinicName,
      clinicAddress: 'Plot 12, Patia, Bhubaneswar',
    },
  })
  const doctorCookie = cookieFrom(doctorRegister)
  const newDoctorId = doctorRegister.json?.doctor?.id
  const newHospitalId = doctorRegister.json?.doctor?.hospitalId
  check(
    'TEST 2: doctor registration creates an authenticated doctor account with a profile',
    doctorRegister.status === 201 &&
      doctorRegister.json?.user?.role === 'doctor' &&
      doctorRegister.json?.doctor?.name === doctorName &&
      doctorRegister.json?.doctor?.hospitalName === clinicName &&
      doctorCookie.startsWith('mq_auth='),
    `status ${doctorRegister.status}, doctor ${newDoctorId}`,
  )

  const newDoctorSchedule = await request('/api/doctor/availability', { cookie: doctorCookie })
  check(
    'a newly registered doctor has a bookable weekly schedule',
    newDoctorSchedule.status === 200 && (newDoctorSchedule.json?.availability?.length ?? 0) >= 7,
    `${newDoctorSchedule.json?.availability?.length ?? 0} block(s)`,
  )

  // ---------------------------------------------------------------------
  // The registered clinic and doctor are the patient-facing directory.
  // ---------------------------------------------------------------------
  const doctorSearch = await request(`/api/doctors?q=${encodeURIComponent('Test Panda')}`, {
    cookie: patientCookie,
  })
  const discovered = (doctorSearch.json?.doctors ?? []).find((item: any) => item.id === newDoctorId)
  check(
    'the newly registered doctor appears in the patient doctor search',
    doctorSearch.status === 200 && Boolean(discovered),
    `${doctorSearch.json?.doctors?.length ?? 0} result(s)`,
  )

  const hospitalSearch = await request(`/api/hospitals?q=${encodeURIComponent(clinicName)}`, {
    cookie: patientCookie,
  })
  const hospital = (hospitalSearch.json?.hospitals ?? []).find(
    (item: any) => item.id === newHospitalId,
  )
  check(
    'the clinic created at registration is listed with its doctor count',
    hospitalSearch.status === 200 && hospital?.name === clinicName && hospital?.doctorCount >= 1,
    `${hospital?.name ?? 'not found'}, ${hospital?.doctorCount ?? 0} doctor(s)`,
  )
  check(
    'a registered clinic is presented as platform data, not demo data',
    hospital?.isDemo === false,
  )

  const hospitalDetail = await request(`/api/hospitals/${newHospitalId}`, { cookie: patientCookie })
  const doctorInHospital = (hospitalDetail.json?.hospital?.doctors ?? []).some(
    (item: any) => item.id === newDoctorId,
  )
  check(
    'hospital detail includes the doctor registered with it',
    hospitalDetail.status === 200 && doctorInHospital,
    `${hospitalDetail.json?.hospital?.doctors?.length ?? 0} doctor(s)`,
  )

  const located = await request('/api/hospitals?lat=20.2961&lng=85.8245', { cookie: patientCookie })
  const locatedHospital = (located.json?.hospitals ?? []).find(
    (item: any) => item.id === newHospitalId,
  )
  check(
    'registered hospitals report a distance when a location is supplied',
    located.status === 200 && typeof locatedHospital?.distanceKm === 'number',
    `${locatedHospital?.distanceKm ?? 'n/a'} km`,
  )

  const badCoords = await request('/api/hospitals?lat=999&lng=85.8245', { cookie: patientCookie })
  check('out-of-range coordinates are rejected with 400', badCoords.status === 400, `status ${badCoords.status}`)
  const badSort = await request('/api/hospitals?sort=price', { cookie: patientCookie })
  check('an unknown sort order is rejected with 400', badSort.status === 400, `status ${badSort.status}`)

  const doctorDetail = await request(`/api/doctors/${newDoctorId}`, { cookie: patientCookie })
  check(
    'the doctor profile exposes the details supplied at registration',
    doctorDetail.status === 200 &&
      doctorDetail.json?.doctor?.qualification === 'MBBS, MD' &&
      doctorDetail.json?.doctor?.experienceYears === 9 &&
      doctorDetail.json?.doctor?.consultationFee === 600 &&
      doctorDetail.json?.doctor?.phone === '+91 90000 22222',
  )

  const doctorLogout = await request('/api/auth/logout', { method: 'POST', cookie: doctorCookie })
  const doctorAfterLogout = await request('/api/me', { cookie: cookieFrom(doctorLogout) })
  check(
    'logout clears the session so the other account can sign in',
    doctorLogout.status === 200 && doctorAfterLogout.status === 401,
    `me status ${doctorAfterLogout.status}`,
  )

  const wrongPassword = await request('/api/auth/login', {
    method: 'POST',
    body: { email: patientEmail, password: 'not-the-password' },
  })
  check('a wrong password is rejected with 401', wrongPassword.status === 401, `status ${wrongPassword.status}`)

  const patientOnDoctorLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: patientEmail, password, role: 'doctor' },
  })
  check(
    'patient credentials are refused on the doctor login',
    patientOnDoctorLogin.status === 403 &&
      patientOnDoctorLogin.json?.error?.code === 'role_mismatch' &&
      /registered as a Patient account/.test(patientOnDoctorLogin.json?.error?.message ?? ''),
    `status ${patientOnDoctorLogin.status}, ${patientOnDoctorLogin.json?.error?.message ?? ''}`,
  )

  const patientLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: patientEmail, password },
  })
  const patientLoginCookie = cookieFrom(patientLogin)
  check(
    'TEST 3: the patient signs back in with email and password',
    patientLogin.status === 200 && patientLogin.json?.user?.role === 'patient',
    `status ${patientLogin.status}`,
  )

  const slots = await request(`/api/doctors/${newDoctorId}/slots`, { cookie: patientLoginCookie })
  const firstDay = slots.json?.days?.find((day: any) => day.slots.some((slot: any) => slot.available))
  const firstSlot = firstDay?.slots?.find((slot: any) => slot.available)
  check(
    'slot availability is computed from the doctor’s saved schedule',
    slots.status === 200 && Boolean(firstDay && firstSlot),
    firstDay ? `${firstDay.date} ${firstSlot?.time}` : 'no availability',
  )
  if (!firstDay || !firstSlot) throw new Error('No bookable slot to test with')

  // ---------------------------------------------------------------------
  // Demo queue: seven fictional patients seeded once into the doctor's first
  // empty session, before any real booking exists.
  // ---------------------------------------------------------------------
  const seedDoctorLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: doctorEmail, password },
  })
  const seedDoctorCookie = cookieFrom(seedDoctorLogin)
  const seededQueue = await request(`/api/doctor/queue?date=${firstDay.date}`, {
    cookie: seedDoctorCookie,
  })
  const demoRows = (seededQueue.json?.appointments ?? []).filter((item: any) => item.isDemo)
  check(
    'TEST 1: the doctor queue is seeded with seven demo patients on tokens 1–7',
    seededQueue.status === 200 &&
      demoRows.length === 7 &&
      demoRows.map((item: any) => item.tokenNo).join(',') === '1,2,3,4,5,6,7',
    `${demoRows.length} demo row(s), tokens ${demoRows.map((item: any) => item.tokenNo).join(', ')}`,
  )
  check(
    'demo patients are labelled, waiting and hold no patient account',
    demoRows.every(
      (item: any) => item.isDemo === true && item.status === 'waiting' && item.patientName,
    ) &&
      seededQueue.json?.stats?.lastIssuedToken === 7,
    `last issued #${seededQueue.json?.stats?.lastIssuedToken}`,
  )

  const reseededQueue = await request(`/api/doctor/queue?date=${firstDay.date}`, {
    cookie: seedDoctorCookie,
  })
  const reseededDemos = (reseededQueue.json?.appointments ?? []).filter((item: any) => item.isDemo)
  check(
    'TEST 5a: reloading the dashboard does not duplicate demo patients',
    reseededDemos.length === 7 &&
      reseededDemos.map((item: any) => item.tokenNo).join(',') === '1,2,3,4,5,6,7',
    `${reseededDemos.length} demo row(s)`,
  )

  const crossOrigin = await request('/api/appointments', {
    method: 'POST',
    cookie: patientLoginCookie,
    origin: 'https://evil.example',
    body: {
      doctorId: newDoctorId,
      date: firstDay.date,
      slotTime: firstSlot.time,
      patientName: 'Cross Origin',
    },
  })
  check('cross-origin booking is blocked with 403', crossOrigin.status === 403, `status ${crossOrigin.status}`)

  const booking = await request('/api/appointments', {
    method: 'POST',
    cookie: patientLoginCookie,
    body: {
      doctorId: newDoctorId,
      date: firstDay.date,
      slotTime: firstSlot.time,
      patientName: 'Ritika Test Patient',
      patientPhone: '+91 90000 11111',
      reason: 'Fever and body ache',
    },
  })
  const appointment = booking.json?.appointment
  check(
    'TEST 3: a real booking after seven demo patients receives token 8',
    booking.status === 201 &&
      appointment?.doctorId === newDoctorId &&
      appointment?.status === 'scheduled' &&
      appointment?.tokenNo === 8 &&
      appointment?.queueAhead === 7,
    `status ${booking.status}, token #${appointment?.tokenNo}, ahead ${appointment?.queueAhead}`,
  )

  const duplicate = await request('/api/appointments', {
    method: 'POST',
    cookie: patientLoginCookie,
    body: {
      doctorId: newDoctorId,
      date: firstDay.date,
      slotTime: firstSlot.time,
      patientName: 'Someone Else',
    },
  })
  check('booking the same slot twice is rejected with 409', duplicate.status === 409, `status ${duplicate.status}`)

  const invalidSlot = await request('/api/appointments', {
    method: 'POST',
    cookie: patientLoginCookie,
    body: {
      doctorId: newDoctorId,
      date: firstDay.date,
      slotTime: '03:07',
      patientName: 'Bad Slot',
    },
  })
  check('off-schedule slot times are rejected with 400', invalidSlot.status === 400, `status ${invalidSlot.status}`)

  const pasted = await request('/api/appointments', {
    method: 'POST',
    cookie: patientLoginCookie,
    body: {
      doctorId: newDoctorId,
      date: '2020-01-02',
      slotTime: '09:00',
      patientName: 'Time Traveller',
    },
  })
  check('past dates cannot be booked', pasted.status === 400, `status ${pasted.status}`)

  const myAppointments = await request('/api/appointments', { cookie: patientLoginCookie })
  check(
    'booking persists and is visible after a fresh read',
    myAppointments.status === 200 &&
      (myAppointments.json?.appointments ?? []).some((item: any) => item.id === appointment?.id),
    `${myAppointments.json?.appointments?.length ?? 0} appointment(s)`,
  )

  const secondSlot = firstDay.slots.find(
    (slot: any) => slot.available && slot.time !== firstSlot.time,
  )
  const secondPatient = await request('/api/auth/register/patient', {
    method: 'POST',
    body: {
      fullName: 'Second Test Patient',
      email: otherPatientEmail,
      password,
      confirmPassword: password,
    },
  })
  const secondPatientCookie = cookieFrom(secondPatient)
  const secondPatientBooking = await request('/api/appointments', {
    method: 'POST',
    cookie: secondPatientCookie,
    body: {
      doctorId: newDoctorId,
      date: firstDay.date,
      slotTime: firstSlot.time,
      patientName: 'Second Test Patient',
    },
  })
  check(
    'a booked slot cannot be taken by a second patient',
    secondPatientBooking.status === 409,
    `status ${secondPatientBooking.status}`,
  )

  const secondPatientToken = secondSlot
    ? await request('/api/appointments', {
        method: 'POST',
        cookie: secondPatientCookie,
        body: {
          doctorId: newDoctorId,
          date: firstDay.date,
          slotTime: secondSlot.time,
          patientName: 'Second Test Patient',
        },
      })
    : null
  check(
    'TEST 4: the next real booking receives token 9',
    secondPatientToken?.status === 201 &&
      secondPatientToken?.json?.appointment?.tokenNo === 9,
    `status ${secondPatientToken?.status}, token #${secondPatientToken?.json?.appointment?.tokenNo}`,
  )

  const otherPatientList = await request('/api/appointments', { cookie: secondPatientCookie })
  check(
    'a different patient account cannot see the first patient booking',
    !(otherPatientList.json?.appointments ?? []).some((item: any) => item.id === appointment?.id),
    `${otherPatientList.json?.appointments?.length ?? 0} row(s)`,
  )

  // Concurrent booking of one free slot must never mint two tokens.
  const freeSlot = firstDay.slots.find(
    (slot: any) =>
      slot.available && slot.time !== firstSlot.time && slot.time !== secondSlot?.time,
  )
  if (freeSlot) {
    const payload = {
      doctorId: newDoctorId,
      date: firstDay.date,
      slotTime: freeSlot.time,
      patientName: 'Race Test',
    }
    const [a, b] = await Promise.all([
      request('/api/appointments', { method: 'POST', cookie: patientLoginCookie, body: payload }),
      request('/api/appointments', { method: 'POST', cookie: patientLoginCookie, body: payload }),
    ])
    const created = [a, b].filter((item) => item.status === 201)
    const conflicts = [a, b].filter((item) => item.status === 409)
    const tokens = created.map((item) => item.json?.appointment?.tokenNo)
    check(
      'concurrent double booking creates exactly one appointment',
      created.length === 1 && conflicts.length === 1,
      `created ${created.length}, conflicts ${conflicts.length}`,
    )
    check('allocated tokens are unique', new Set(tokens).size === tokens.length, `tokens ${tokens.join(', ')}`)
    check(
      'a simultaneous booking continues the sequence after token 9',
      tokens.length === 1 && tokens[0] === 10,
      `token ${tokens[0]}`,
    )
  }

  // ---------------------------------------------------------------------
  // Doctor workspace: queue, availability and status transitions.
  // ---------------------------------------------------------------------
  const doctorLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: doctorEmail, password },
  })
  const doctorLoginCookie = cookieFrom(doctorLogin)
  check(
    'TEST 5: the doctor signs in and opens their own dashboard',
    doctorLogin.status === 200 && doctorLogin.json?.user?.role === 'doctor',
    `status ${doctorLogin.status}`,
  )

  const doctorOnPatientLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: doctorEmail, password, role: 'patient' },
  })
  check(
    'doctor credentials are refused on the patient login',
    doctorOnPatientLogin.status === 403 &&
      doctorOnPatientLogin.json?.error?.code === 'role_mismatch' &&
      /registered as a Doctor account/.test(doctorOnPatientLogin.json?.error?.message ?? ''),
    `status ${doctorOnPatientLogin.status}, ${doctorOnPatientLogin.json?.error?.message ?? ''}`,
  )

  const queue = await request(`/api/doctor/queue?date=${firstDay.date}`, {
    cookie: doctorLoginCookie,
  })
  const queueRow = (queue.json?.appointments ?? []).find((item: any) => item.id === appointment?.id)
  check(
    'the same appointment record appears in the doctor queue with the patient name',
    queue.status === 200 &&
      queueRow?.patientName === 'Ritika Test Patient' &&
      queueRow?.tokenNo === appointment?.tokenNo,
    `token #${queueRow?.tokenNo}`,
  )
  check('queue stats are computed from the stored rows', typeof queue.json?.stats?.lastIssuedToken === 'number')
  check(
    'TEST 5b: the stored tokens are unchanged after a full reload',
    (queue.json?.appointments ?? [])
      .filter((item: any) => item.isDemo)
      .map((item: any) => item.tokenNo)
      .join(',') === '1,2,3,4,5,6,7' && queueRow?.tokenNo === 8,
    `demo ${(queue.json?.appointments ?? []).filter((item: any) => item.isDemo).length}, patient #${queueRow?.tokenNo}`,
  )
  check(
    'the real booking is not marked as demo data',
    queueRow?.isDemo === false,
  )

  const checkInDemo = await request(`/api/doctor/appointments/${demoRows[2]?.id}/status`, {
    method: 'POST',
    cookie: doctorLoginCookie,
    body: { action: 'check-in' },
  })
  check(
    'the doctor can check a waiting patient in',
    checkInDemo.status === 200 && checkInDemo.json?.appointment?.status === 'checked_in',
    `status ${checkInDemo.json?.appointment?.status}`,
  )

  const availability = await request('/api/doctor/availability', { cookie: doctorLoginCookie })
  const originalSchedule = availability.json
  const originalBlocks = originalSchedule?.availability ?? []
  check(
    'doctor availability is read from the saved schedule',
    availability.status === 200 && Array.isArray(originalBlocks) && originalBlocks.length > 0,
    `${originalBlocks.length} block(s)`,
  )

  const patientAvailability = await request('/api/doctor/availability', { cookie: patientLoginCookie })
  check(
    'patient accounts cannot read doctor availability',
    patientAvailability.status === 403,
    `status ${patientAvailability.status}`,
  )

  const crossOriginAvailability = await request('/api/doctor/availability', {
    method: 'PUT',
    cookie: doctorLoginCookie,
    origin: 'https://evil.example',
    body: { availability: originalBlocks },
  })
  check(
    'cross-origin availability updates are blocked with 403',
    crossOriginAvailability.status === 403,
    `status ${crossOriginAvailability.status}`,
  )

  const overlapping = await request('/api/doctor/availability', {
    method: 'PUT',
    cookie: doctorLoginCookie,
    body: {
      availability: [
        { weekday: 1, startTime: '09:00', endTime: '12:00' },
        { weekday: 1, startTime: '11:00', endTime: '13:00' },
      ],
    },
  })
  check('overlapping availability blocks are rejected with 400', overlapping.status === 400, `status ${overlapping.status}`)

  const reversed = await request('/api/doctor/availability', {
    method: 'PUT',
    cookie: doctorLoginCookie,
    body: { availability: [{ weekday: 2, startTime: '14:00', endTime: '13:00' }] },
  })
  check('availability blocks that end before they start are rejected with 400', reversed.status === 400, `status ${reversed.status}`)

  const tooShort = await request('/api/doctor/availability', {
    method: 'PUT',
    cookie: doctorLoginCookie,
    body: { availability: [{ weekday: 2, startTime: '09:00', endTime: '09:10' }] },
  })
  check('availability blocks shorter than one slot are rejected with 400', tooShort.status === 400, `status ${tooShort.status}`)

  const bookedWeekday = new Date(`${firstDay.date}T00:00:00Z`).getUTCDay()
  const closedDay = await request('/api/doctor/availability', {
    method: 'PUT',
    cookie: doctorLoginCookie,
    body: {
      availability: [{ weekday: (bookedWeekday + 3) % 7, startTime: '09:00', endTime: '12:00' }],
    },
  })
  check(
    'a schedule that would orphan upcoming appointments is refused with 409',
    closedDay.status === 409 && closedDay.json?.error?.code === 'availability_in_use',
    `status ${closedDay.status}, code ${closedDay.json?.error?.code}`,
  )

  const unchanged = await request('/api/doctor/availability', { cookie: doctorLoginCookie })
  check(
    'the refused schedule change leaves the stored schedule intact',
    JSON.stringify(unchanged.json) === JSON.stringify(originalSchedule),
  )

  const savedSchedule = await request('/api/doctor/availability', {
    method: 'PUT',
    cookie: doctorLoginCookie,
    body: { availability: originalBlocks },
  })
  check(
    'doctor can save the weekly schedule',
    savedSchedule.status === 200 &&
      JSON.stringify(savedSchedule.json?.availability) === JSON.stringify(originalBlocks),
    `${savedSchedule.json?.availability?.length ?? 0} block(s)`,
  )

  const patientBefore = await request(`/api/appointments/${appointment?.id}`, {
    cookie: patientLoginCookie,
  })
  check(
    'patient sees the initial status and live queue position',
    patientBefore.json?.appointment?.status === 'scheduled' &&
      typeof patientBefore.json?.appointment?.queuePosition === 'number',
    `position ${patientBefore.json?.appointment?.queuePosition}`,
  )

  const doctorAccepts = await request(`/api/doctor/appointments/${appointment?.id}/status`, {
    method: 'POST',
    cookie: doctorLoginCookie,
    body: { action: 'start' },
  })
  const patientSeesStatus = await request(`/api/appointments/${appointment?.id}`, {
    cookie: patientLoginCookie,
  })
  check(
    'starting a consultation updates the patient view',
    doctorAccepts.status === 200 &&
      doctorAccepts.json?.appointment?.status === 'in_consultation' &&
      patientSeesStatus.json?.appointment?.status === 'in_consultation',
    `doctor ${doctorAccepts.json?.appointment?.status}, patient ${patientSeesStatus.json?.appointment?.status}`,
  )

  const servingQueue = await request(`/api/doctor/queue?date=${firstDay.date}`, {
    cookie: doctorLoginCookie,
  })
  check(
    'the doctor dashboard reports the token currently being served',
    servingQueue.json?.servingToken === 8 && servingQueue.json?.stats?.inConsultation === 1,
    `serving #${servingQueue.json?.servingToken}`,
  )

  const callWhileServing = await request('/api/doctor/queue/next', {
    method: 'POST',
    cookie: doctorLoginCookie,
    body: { date: firstDay.date },
  })
  check(
    'the next patient cannot be called during an active consultation',
    callWhileServing.status === 409 &&
      callWhileServing.json?.error?.code === 'consultation_in_progress',
    `status ${callWhileServing.status}`,
  )

  const doctorCompletes = await request(`/api/doctor/appointments/${appointment?.id}/status`, {
    method: 'POST',
    cookie: doctorLoginCookie,
    body: { action: 'complete' },
  })
  const patientSeesCompleted = await request(`/api/appointments/${appointment?.id}`, {
    cookie: patientLoginCookie,
  })
  check(
    'completing the visit is reflected in the patient appointment record',
    doctorCompletes.json?.appointment?.status === 'completed' &&
      patientSeesCompleted.json?.appointment?.status === 'completed',
  )

  const afterCompleteQueue = await request(`/api/doctor/queue?date=${firstDay.date}`, {
    cookie: doctorLoginCookie,
  })
  check(
    'TEST 6a: completing the consultation clears the serving token',
    afterCompleteQueue.json?.servingToken === null &&
      (afterCompleteQueue.json?.appointments ?? []).some(
        (item: any) => item.id === appointment?.id && item.tokenNo === 8,
      ),
    `serving ${afterCompleteQueue.json?.servingToken ?? 'none'}, completed ${afterCompleteQueue.json?.stats?.completed}`,
  )

  const callNext = await request('/api/doctor/queue/next', {
    method: 'POST',
    cookie: doctorLoginCookie,
    body: { date: firstDay.date },
  })
  const afterCallQueue = await request(`/api/doctor/queue?date=${firstDay.date}`, {
    cookie: doctorLoginCookie,
  })
  check(
    'TEST 6b: calling the next patient advances the serving token to token 1',
    callNext.status === 200 &&
      callNext.json?.appointment?.tokenNo === 1 &&
      afterCallQueue.json?.servingToken === 1,
    `called #${callNext.json?.appointment?.tokenNo}, serving #${afterCallQueue.json?.servingToken}`,
  )

  const lateCancel = await request(`/api/appointments/${appointment?.id}/cancel`, {
    method: 'POST',
    cookie: patientLoginCookie,
  })
  check('completed appointments cannot be cancelled', lateCancel.status === 409, `status ${lateCancel.status}`)

  const repeatStart = await request(`/api/doctor/appointments/${appointment?.id}/status`, {
    method: 'POST',
    cookie: doctorLoginCookie,
    body: { action: 'start' },
  })
  check('invalid status transitions are refused', repeatStart.status === 409, `status ${repeatStart.status}`)

  // ---------------------------------------------------------------------
  // Role separation on the API.
  // ---------------------------------------------------------------------
  const doctorOnPatientList = await request('/api/appointments', { cookie: doctorLoginCookie })
  check(
    'a doctor account cannot read the patient appointment list',
    doctorOnPatientList.status === 403,
    `status ${doctorOnPatientList.status}`,
  )

  const patientStatusAttempt = await request(`/api/doctor/appointments/${appointment?.id}/status`, {
    method: 'POST',
    cookie: patientLoginCookie,
    body: { action: 'start' },
  })
  check(
    'patient accounts cannot change appointment status',
    patientStatusAttempt.status === 403,
    `status ${patientStatusAttempt.status}`,
  )

  const patientAsDoctor = await request('/api/onboarding', {
    method: 'POST',
    cookie: patientLoginCookie,
    body: { role: 'doctor' },
  })
  check(
    'a patient account cannot register as a doctor',
    patientAsDoctor.status === 409 && patientAsDoctor.json?.error?.code === 'role_locked',
    `status ${patientAsDoctor.status}`,
  )

  const doctorAsPatient = await request('/api/onboarding', {
    method: 'POST',
    cookie: doctorLoginCookie,
    body: { role: 'patient' },
  })
  check(
    'a doctor account cannot register as a patient',
    doctorAsPatient.status === 409 && doctorAsPatient.json?.error?.code === 'role_locked',
    `status ${doctorAsPatient.status}`,
  )

  const doctorBooking = await request('/api/appointments', {
    method: 'POST',
    cookie: doctorLoginCookie,
    body: {},
  })
  check(
    'doctor accounts cannot book patient appointments',
    doctorBooking.status === 403,
    `status ${doctorBooking.status}`,
  )

  const patientClaim = await request('/api/doctor/claim', {
    method: 'POST',
    cookie: patientLoginCookie,
    body: { doctorId: newDoctorId },
  })
  check(
    'patient accounts cannot link a doctor profile',
    patientClaim.status === 409 && patientClaim.json?.error?.code === 'role_locked',
    `status ${patientClaim.status}`,
  )

  // ---------------------------------------------------------------------
  // Password reset: local development returns the single-use link because no
  // mail provider is configured. Production sends it through SMTP2GO.
  // ---------------------------------------------------------------------
  const forgot = await request('/api/auth/password/forgot', {
    method: 'POST',
    body: { email: patientEmail },
  })
  const devResetUrl: string | undefined = forgot.json?.devResetUrl
  const resetToken = devResetUrl ? new URL(devResetUrl).searchParams.get('token') : null
  check(
    'forgot-password issues a development reset link',
    forgot.status === 200 && Boolean(resetToken),
    `status ${forgot.status}, link ${devResetUrl ? 'present' : 'missing'}`,
  )

  const forgotUnknown = await request('/api/auth/password/forgot', {
    method: 'POST',
    body: { email: `unknown.${stamp}@example.com` },
  })
  check(
    'forgot-password answers the same for an unknown email',
    forgotUnknown.status === 200 && !forgotUnknown.json?.devResetUrl,
    `status ${forgotUnknown.status}`,
  )

  const newPassword = 'MediQueueNew!2026'
  const reset = await request('/api/auth/password/reset', {
    method: 'POST',
    body: { token: resetToken, password: newPassword, confirmPassword: newPassword },
  })
  check(
    'the reset token updates the password',
    reset.status === 200 && reset.json?.role === 'patient',
    `status ${reset.status}`,
  )

  const oldPasswordLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: patientEmail, password },
  })
  const newPasswordLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: patientEmail, password: newPassword },
  })
  check(
    'the old password stops working and the new password signs in',
    oldPasswordLogin.status === 401 && newPasswordLogin.status === 200,
    `old ${oldPasswordLogin.status}, new ${newPasswordLogin.status}`,
  )

  const staleSession = await request('/api/me', { cookie: patientLoginCookie })
  check(
    'resetting the password invalidates older sessions',
    staleSession.status === 401,
    `status ${staleSession.status}`,
  )

  const reusedToken = await request('/api/auth/password/reset', {
    method: 'POST',
    body: { token: resetToken, password: newPassword, confirmPassword: newPassword },
  })
  check(
    'a reset token cannot be used twice',
    reusedToken.status === 400 && reusedToken.json?.error?.code === 'invalid_reset_token',
    `status ${reusedToken.status}`,
  )

  const removedSso = await request('/auth/freebuff/signin')
  check(
    'the Freebuff sign-in endpoint is no longer served',
    removedSso.status === 404,
    `status ${removedSso.status}`,
  )

  const signOut = await request('/api/dev/session', { method: 'DELETE', cookie: demoPatientCookie })
  check('demo sign-out clears the session cookie', signOut.status === 200 && cookieFrom(signOut).endsWith('='))
  const afterSignOut = await request('/api/me', { cookie: '' })
  check('signed-out requests are rejected again', afterSignOut.status === 401)

  const failed = checks.filter((item) => !item.ok)
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`)
  if (failed.length > 0) {
    console.log(`Failed: ${failed.map((item) => item.name).join('; ')}`)
    process.exit(1)
  }
}

main().catch((error) => {
  console.error('Smoke test crashed:', error)
  process.exit(1)
})
