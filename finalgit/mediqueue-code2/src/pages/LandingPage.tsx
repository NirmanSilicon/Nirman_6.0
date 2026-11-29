import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarCheck2,
  Clock3,
  HeartPulse,
  ListOrdered,
  MapPin,
  ShieldCheck,
  Stethoscope,
  Ticket,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import type { DoctorSummary, HospitalSummary, Specialty } from '@shared/api'
import { RatingSummary } from '@/components/domain/DoctorRating'
import { HeartVitalsStage } from '@/components/domain/HeartVitalsStage'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { buttonClasses } from '@/components/ui/Button'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'
import { useSession } from '@/lib/session'

const FEATURES = [
  {
    icon: MapPin,
    title: 'Find care near you',
    body: 'Search hospitals by name, locality or PIN, and open a clear profile with specialties and doctors.',
    featured: true,
  },
  {
    icon: CalendarCheck2,
    title: 'Book a real time slot',
    body: 'Slots come from each doctor’s weekly schedule and existing bookings, so double booking is prevented.',
  },
  {
    icon: Ticket,
    title: 'A unique queue token',
    body: 'Every booking gets the next token for that doctor and date, so two patients can never share one.',
  },
  {
    icon: ListOrdered,
    title: 'Live queue position',
    body: 'Patients see how many people are ahead; doctors move the queue forward from their own workspace.',
  },
  {
    icon: ShieldCheck,
    title: 'Server-side authorization',
    body: 'Patients only reach their own appointments. Doctors only reach their own queue.',
  },
  {
    icon: Stethoscope,
    title: 'Built for both sides',
    body: 'Patients book and track. Doctors call, consult and complete — on the same records.',
  },
]

const STEPS = [
  {
    title: 'Find a hospital or doctor',
    body: 'Browse the directory, filter by specialty, and open the hospital or doctor profile.',
    icon: Building2,
  },
  {
    title: 'Pick a slot and book',
    body: 'Choose from the next seven days of availability. Your token is created with the booking.',
    icon: CalendarCheck2,
  },
  {
    title: 'Track the queue live',
    body: 'Your dashboard shows token, position and status while the doctor moves the visit forward.',
    icon: Clock3,
  },
]

interface Catalog {
  hospitals: HospitalSummary[]
  doctors: DoctorSummary[]
  specialties: Specialty[]
}

export function LandingPage() {
  const { me } = useSession()
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set())

  useEffect(() => {
    let cancelled = false
    Promise.all([api.hospitals(), api.doctors(), api.specialties()])
      .then(([hospitals, doctors, specialties]) => {
        if (cancelled) return
        setCatalog({
          hospitals: hospitals.hospitals,
          doctors: doctors.doctors,
          specialties: specialties.specialties,
        })
      })
      .catch(() => {
        if (!cancelled) setCatalog({ hospitals: [], doctors: [], specialties: [] })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const hasListings = Boolean(catalog && catalog.hospitals.length + catalog.doctors.length > 0)
  const featuredDoctors = catalog?.doctors.slice(0, 4) ?? []
  const featured = FEATURES[0]
  const FeaturedIcon = featured.icon
  const remainingFeatures = FEATURES.slice(1)

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-32 top-10 h-[30rem] w-[30rem] rounded-full border border-brand/[0.06]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute right-16 top-32 h-52 w-52 rounded-full border border-aqua/10"
          />

          <div className="mx-auto grid w-full max-w-[76rem] grid-cols-1 items-center gap-12 px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1.03fr_0.97fr] lg:gap-14 lg:px-8 lg:pb-24 lg:pt-20">
            <div className="page-enter">
              <p className="eyebrow">The waiting room, reimagined</p>
              <h1 className="mt-5 max-w-[37rem] font-display text-[3.5rem] leading-[0.9] text-brand-dark sm:text-[4.6rem] lg:text-[5.2rem]">
                Your health,
                <br />
                without the
                <br />
                <span className="italic text-brand">waiting.</span>
              </h1>
              <p className="mt-6 max-w-lg text-[13.5px] leading-relaxed text-ink-soft">
                MediQueue replaces the crowded corridor with a calm, real-time queue. Find care,
                book an available slot, and follow your token from scheduled to completed.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/app/care" className={buttonClasses({ size: 'lg' })}>
                  Find care
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <a href="#how-it-works" className={buttonClasses({ size: 'lg', variant: 'secondary' })}>
                  See how it works
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-line/75 pt-5 text-[10.5px] font-semibold text-ink-soft">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-aqua" aria-hidden />
                  Account-scoped access
                </span>
                <span className="h-3 w-px bg-line" aria-hidden />
                <span className="inline-flex items-center gap-1.5">
                  <Ticket className="h-3.5 w-3.5 text-aqua" aria-hidden />
                  One token per booking
                </span>
                <span className="h-3 w-px bg-line" aria-hidden />
                <span className="inline-flex items-center gap-1.5">
                  <HeartPulse className="h-3.5 w-3.5 text-aqua" aria-hidden />
                  Built for real clinics
                </span>
              </div>
            </div>

            <div className="page-enter relative mx-auto w-full max-w-[30rem] pb-10 lg:mx-0 lg:max-w-none">
              <div
                aria-hidden
                className="absolute -right-4 -top-4 hidden h-28 w-28 border-r border-t border-brand/15 sm:block"
              />
              <figure className="relative isolate aspect-[4/3] overflow-hidden rounded-2xl border border-white/12 bg-[#04121f] shadow-[0_40px_90px_-48px_rgba(16,42,67,0.75)] sm:aspect-[5/4] lg:aspect-[4/4.7]">
                <div aria-hidden className="rule-grid pointer-events-none absolute inset-0 opacity-[0.16]" />
                <HeartVitalsStage className="absolute inset-0 overflow-hidden" />

                <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-5">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[8.5px] font-extrabold uppercase tracking-[0.22em] text-white/55">
                      <span className="h-1.5 w-1.5 rounded-full bg-aqua pulse-dot" aria-hidden />
                      Live vitals
                    </p>
                    <p className="mt-1.5 font-display text-[1.4rem] leading-none text-white/90 sm:text-[1.55rem]">
                      Sinus rhythm
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1.5 text-right backdrop-blur">
                    <p className="text-[7.5px] font-extrabold uppercase tracking-[0.16em] text-white/40">
                      Heart rate
                    </p>
                    <p className="text-[13px] font-extrabold leading-none text-aqua tabular-nums">
                      72 <span className="text-[8px] font-bold text-white/45">BPM</span>
                    </p>
                  </div>
                </div>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04121f] via-[#04121f]/82 to-transparent px-5 pb-5 pt-16 text-white sm:px-6 sm:pb-6 sm:pr-[19.5rem] sm:pt-20">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-aqua">MediQueue · Care, in order</p>
                  <p className="mt-2 max-w-xs font-display text-[1.5rem] leading-[1.05] sm:text-[1.65rem]">
                    One visit. One token. One calm wait.
                  </p>
                  <p className="mt-2.5 text-[8.5px] font-extrabold uppercase tracking-[0.16em] text-white/38">
                    Est. for real clinics
                  </p>
                </div>
              </figure>

              <div className="relative mt-3 w-full rounded-xl border border-line/90 bg-white/95 p-4 shadow-[0_24px_50px_-30px_rgba(16,42,67,0.5)] backdrop-blur sm:absolute sm:-bottom-1 sm:right-5 sm:mt-0 sm:w-[18rem]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-ink-soft">
                    Live directory
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-[9px] font-bold text-brand">
                    <span className="h-1.5 w-1.5 rounded-full bg-aqua pulse-dot" aria-hidden />
                    Connected
                  </span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[2rem] font-extrabold leading-none tracking-[-0.06em] text-brand-dark tabular-nums">
                      {catalog ? catalog.doctors.length : '—'}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-ink-soft">
                      registered doctors
                    </p>
                  </div>
                  <div className="flex -space-x-2">
                    {featuredDoctors.slice(0, 3).map((doctor) =>
                      doctor.picture && !failedImages.has(doctor.id) ? (
                        <img
                          key={doctor.id}
                          src={doctor.picture}
                          alt=""
                          className="h-7 w-7 rounded-full border-2 border-white object-cover"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((previous) => new Set(previous).add(doctor.id))
                          }
                        />
                      ) : (
                        <span
                          key={doctor.id}
                          className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-brand-soft text-[8px] font-extrabold text-brand"
                        >
                          {initials(doctor.name)}
                        </span>
                      ),
                    )}
                    {featuredDoctors.length === 0 ? (
                      <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-brand-soft text-brand">
                        <Stethoscope className="h-3 w-3" aria-hidden />
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-2.5 text-[10px]">
                  <span className="font-semibold text-ink-soft">
                    {catalog ? `${catalog.hospitals.length} hospitals` : 'Loading hospitals'}
                  </span>
                  <Link to="/app/care" className="font-bold text-brand">
                    Browse care →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {hasListings && catalog ? (
            <div className="border-y border-line/70 bg-white/55">
              <dl className="mx-auto grid w-full max-w-[76rem] grid-cols-3 divide-x divide-line/70 px-4 sm:px-6 lg:px-8">
                {[
                  { value: catalog.hospitals.length, label: 'Hospitals listed', icon: Building2 },
                  { value: catalog.doctors.length, label: 'Doctors available', icon: Stethoscope },
                  { value: catalog.specialties.length, label: 'Specialties covered', icon: HeartPulse },
                ].map((stat) => {
                  const Icon = stat.icon
                  return (
                    <div key={stat.label} className="flex items-center gap-3 px-3 py-4 sm:gap-4 sm:px-6 sm:py-5">
                      <Icon className="hidden h-4 w-4 text-brand/55 sm:block" aria-hidden />
                      <div>
                        <dt className="text-[1.35rem] font-extrabold leading-none tracking-[-0.05em] text-brand-dark tabular-nums">
                          {stat.value}
                        </dt>
                        <dd className="mt-1 text-[9px] font-extrabold uppercase tracking-[0.11em] text-ink-soft">
                          {stat.label}
                        </dd>
                      </div>
                    </div>
                  )
                })}
              </dl>
            </div>
          ) : null}
        </section>

        <section id="how-it-works" className="border-b border-line/70 bg-white/65 py-16 lg:py-24">
          <div className="mx-auto w-full max-w-[76rem] px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-[0.72fr_1.28fr] lg:gap-14">
              <div>
                <p className="eyebrow">How it works</p>
                <h2 className="mt-4 max-w-md font-display text-[2.6rem] leading-[0.98] text-brand-dark sm:text-[3.2rem]">
                  Three steps from search to consultation.
                </h2>
                <p className="mt-4 max-w-sm text-[12.5px] leading-relaxed text-ink-soft">
                  Every booking, token and status change is stored in the MediQueue database, so the
                  patient and doctor views always agree.
                </p>
              </div>

              <ol className="grid grid-cols-1 sm:grid-cols-3">
                {STEPS.map((step, index) => {
                  const Icon = step.icon
                  return (
                    <li
                      key={step.title}
                      className={cn(
                        'relative border-t border-line/80 pb-2 pt-6 sm:px-6 sm:pt-7',
                        index === 0 ? 'sm:pl-0' : 'sm:border-l',
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-display text-[2.7rem] leading-none text-brand/35">
                          0{index + 1}
                        </span>
                        <span className="grid h-9 w-9 place-items-center rounded-lg border border-brand/10 bg-brand-soft/60 text-brand">
                          <Icon className="h-4 w-4" aria-hidden />
                        </span>
                      </div>
                      <h3 className="mt-5 text-[13px] font-extrabold text-brand-dark">{step.title}</h3>
                      <p className="mt-2 text-[11.5px] leading-relaxed text-ink-soft">{step.body}</p>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>
        </section>

        <section id="features" className="py-16 lg:py-24">
          <div className="mx-auto w-full max-w-[76rem] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">The platform</p>
                <h2 className="mt-4 max-w-2xl font-display text-[2.6rem] leading-[0.98] text-brand-dark sm:text-[3.2rem]">
                  A queue system that behaves like a real one.
                </h2>
              </div>
              <Link
                to="/help"
                className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-brand underline decoration-brand/20 underline-offset-4"
              >
                Read the care guide
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <article className="bg-deep-gradient relative overflow-hidden rounded-2xl border border-white/10 p-6 text-white shadow-[0_30px_60px_-38px_rgba(16,42,67,0.7)] sm:p-8 lg:col-span-7 lg:row-span-2">
                <div aria-hidden className="rule-grid absolute inset-0 opacity-40" />
                <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-aqua/15" />
                <div className="relative flex h-full flex-col">
                  <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/12 bg-white/[0.06] text-aqua">
                    <FeaturedIcon className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="mt-8 text-[9px] font-extrabold uppercase tracking-[0.18em] text-aqua">
                    Start here
                  </p>
                  <h3 className="mt-2 max-w-md font-display text-[2.1rem] leading-[1.02] text-white">
                    Find the right care, not just the nearest door.
                  </h3>
                  <p className="mt-3 max-w-md text-[12px] leading-relaxed text-white/62">
                    {featured.body}
                  </p>

                  <div className="mt-7 rounded-xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-sm">
                    <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2.5 text-[11px] text-white/55">
                      <MapPin className="h-3.5 w-3.5 text-aqua" aria-hidden />
                      Hospital, locality or PIN
                      <span className="ml-auto rounded border border-white/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white/35">
                        Directory
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(catalog?.specialties ?? []).slice(0, 5).map((specialty) => (
                        <span
                          key={specialty.id}
                          className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[9px] font-semibold text-white/55"
                        >
                          {specialty.name}
                        </span>
                      ))}
                      {!catalog ? (
                        <span className="h-5 w-28 skeleton rounded" />
                      ) : null}
                      {catalog && catalog.specialties.length === 0 ? (
                        <span className="text-[10px] text-white/40">Specialties load with the directory.</span>
                      ) : null}
                    </div>
                  </div>

                  <Link
                    to="/app/care"
                    className="relative mt-auto inline-flex items-center gap-1.5 pt-7 text-[11.5px] font-bold text-white"
                  >
                    Open the hospital directory
                    <ArrowRight className="h-3.5 w-3.5 text-aqua" aria-hidden />
                  </Link>
                </div>
              </article>

              {remainingFeatures.slice(0, 2).map((feature) => {
                const Icon = feature.icon
                return (
                  <article key={feature.title} className="lift rounded-2xl border border-line/85 bg-white p-5 shadow-card sm:p-6 lg:col-span-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-lg border border-brand/10 bg-brand-soft/65 text-brand">
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-ink-soft/45">
                        Core
                      </span>
                    </div>
                    <h3 className="mt-4 text-[13.5px] font-extrabold text-brand-dark">{feature.title}</h3>
                    <p className="mt-2 text-[11.5px] leading-relaxed text-ink-soft">{feature.body}</p>
                  </article>
                )
              })}

              {remainingFeatures.slice(2).map((feature) => {
                const Icon = feature.icon
                return (
                  <article key={feature.title} className="lift rounded-2xl border border-line/85 bg-white p-5 shadow-card lg:col-span-4">
                    <span className="grid h-9 w-9 place-items-center rounded-lg border border-brand/10 bg-brand-soft/65 text-brand">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <h3 className="mt-4 text-[12.5px] font-extrabold text-brand-dark">{feature.title}</h3>
                    <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">{feature.body}</p>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-line/70 bg-white/65 py-16 lg:py-20">
          <div className="mx-auto w-full max-w-[76rem] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">On the directory</p>
                <h2 className="mt-4 font-display text-[2.4rem] leading-none text-brand-dark sm:text-[2.9rem]">
                  Doctors you can reach today.
                </h2>
              </div>
              <Link to="/app/doctors" className={buttonClasses({ size: 'sm', variant: 'secondary' })}>
                View all doctors
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>

            {catalog === null ? (
              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="h-[7.5rem] rounded-xl border border-line/70 bg-white p-4">
                    <div className="flex gap-3">
                      <div className="skeleton h-10 w-10 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <div className="skeleton h-3 w-2/3 rounded" />
                        <div className="skeleton h-2.5 w-full rounded" />
                        <div className="skeleton h-2.5 w-4/5 rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : featuredDoctors.length === 0 ? (
              <p className="mt-7 rounded-xl border border-dashed border-line-strong/80 bg-white/70 px-5 py-10 text-center text-[12px] text-ink-soft">
                No doctors are listed yet. The directory updates as clinicians join.
              </p>
            ) : (
              <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {featuredDoctors.map((doctor) => (
                  <li key={doctor.id}>
                    <Link
                      to="/app/doctors"
                      className="lift group flex h-full flex-col rounded-xl border border-line/85 bg-white p-4 shadow-card"
                    >
                      <div className="flex items-start gap-3">
                        {doctor.picture && !failedImages.has(doctor.id) ? (
                          <img
                            src={doctor.picture}
                            alt={doctor.name}
                            className="h-10 w-10 shrink-0 rounded-lg object-cover"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((previous) => new Set(previous).add(doctor.id))
                            }
                          />
                        ) : (
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-gradient text-[10px] font-extrabold text-white">
                            {initials(doctor.name)}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-extrabold text-brand-dark">
                            {doctor.name}
                          </p>
                          <p className="mt-0.5 truncate text-[10px] font-semibold text-brand">
                            {doctor.specialization}
                          </p>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 text-ink-soft/40 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                      </div>
                      <p className="mt-3 line-clamp-1 text-[10px] text-ink-soft">{doctor.hospitalName}</p>
                      <div className="mt-auto flex items-center justify-between border-t border-line/60 pt-2.5">
                        <RatingSummary
                          average={doctor.ratingAverage}
                          count={doctor.ratingCount}
                          className="mt-0"
                        />
                        <span className="text-[9px] font-bold text-brand">Profile →</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="mx-auto w-full max-w-[76rem] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="bg-ticket-gradient relative overflow-hidden rounded-2xl border border-white/10 p-6 text-white shadow-[0_36px_80px_-46px_rgba(16,42,67,0.8)] sm:p-10 lg:p-12">
            <div aria-hidden className="rule-grid absolute inset-0 opacity-35" />
            <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
            <div aria-hidden className="absolute -bottom-32 right-24 h-64 w-64 rounded-full bg-aqua/15 blur-3xl" />

            <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-aqua">For doctors</p>
                <h2 className="mt-3 max-w-xl font-display text-[2.5rem] leading-[0.98] sm:text-[3.2rem]">
                  Your OPD queue, finally in one view.
                </h2>
                <p className="mt-4 max-w-lg text-[12.5px] leading-relaxed text-white/65">
                  See every token for the day, start the consultation, mark it complete or record a
                  no-show. Status changes save immediately and appear on the patient’s appointment
                  page.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    to={me?.user.role === 'doctor' ? '/app/doctor' : '/signin?next=%2Fapp%2Fdoctor&role=doctor'}
                    className={buttonClasses({ size: 'md', variant: 'secondary' })}
                  >
                    {me ? 'Open workspace' : 'Doctor sign in'}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <Link
                    to="/app"
                    className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-white/20 px-4 text-[12px] font-bold text-white transition hover:bg-white/10"
                  >
                    <Users className="h-4 w-4" aria-hidden />
                    Patient dashboard
                  </Link>
                </div>
              </div>

              <div className="rounded-xl border border-white/12 bg-white/[0.055] p-4 backdrop-blur-sm sm:p-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3 text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/55">
                  <span>Doctor workspace</span>
                  <span className="inline-flex items-center gap-1.5 text-aqua">
                    <span className="h-1.5 w-1.5 rounded-full bg-aqua pulse-dot" aria-hidden />
                    Live
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {[
                    'Every token for the day in one queue',
                    'Call the next patient and start the visit',
                    'Completed visits update the patient instantly',
                  ].map((line, index) => (
                    <div
                      key={line}
                      className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-white/[0.04] px-3 py-2.5"
                    >
                      <span className="grid h-5 w-5 place-items-center rounded border border-white/10 text-[8px] font-extrabold text-aqua">
                        0{index + 1}
                      </span>
                      <span className="text-[10.5px] font-medium leading-snug text-white/70">{line}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-[8.5px] font-bold uppercase tracking-[0.14em] text-white/35">
                  <ShieldCheck className="h-3 w-3" aria-hidden />
                  Connected to the patient view
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/70 bg-white/55">
        <div className="mx-auto w-full max-w-[76rem] px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row">
            <div>
              <p className="text-[13px] font-extrabold tracking-[-0.03em] text-brand-dark">MediQueue</p>
              <p className="mt-1 text-[10.5px] text-ink-soft">Care, in order.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[10.5px] font-semibold text-ink-soft">
              <Link to="/" className="transition hover:text-brand">
                Choose your role
              </Link>
              <a href="#how-it-works" className="transition hover:text-brand">
                How it works
              </a>
              <Link to="/help" className="transition hover:text-brand">
                Help &amp; customer care
              </Link>
              {me ? (
                <Link to={me.user.role === 'doctor' ? '/app/doctor' : '/app'} className="font-bold text-brand">
                  Open dashboard
                </Link>
              ) : (
                <Link to="/signin?role=patient" className="font-bold text-brand">
                  Sign in
                </Link>
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-2 border-t border-line/60 pt-4 text-[9.5px] text-ink-soft/70 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} MediQueue · Appointments and queue management</p>
            <p>Built around real availability, not estimated waits.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
