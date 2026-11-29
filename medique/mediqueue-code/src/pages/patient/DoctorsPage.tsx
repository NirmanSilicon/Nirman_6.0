import { Search, SlidersHorizontal, Stethoscope } from 'lucide-react'
import { useEffect, useState } from 'react'

import type { DoctorSummary, Specialty } from '@shared/api'
import { DoctorCard } from '@/components/domain/DoctorCard'
import { EmptyState, ErrorNote, Skeleton } from '@/components/ui/Feedback'
import { Input, Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/Layout'
import { api } from '@/lib/api'

export function DoctorsPage() {
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [doctors, setDoctors] = useState<DoctorSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .specialties()
      .then((response) => setSpecialties(response.specialties))
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(query.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let cancelled = false
    setDoctors(null)
    api
      .doctors({ q: term || undefined, specialty: specialty || undefined })
      .then((response) => {
        if (cancelled) return
        setDoctors(response.doctors)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setDoctors([])
        setError(cause instanceof Error ? cause.message : 'Could not load doctors')
      })
    return () => {
      cancelled = true
    }
  }, [term, specialty])

  const resultLabel =
    doctors === null
      ? 'Searching the directory'
      : `${doctors.length} doctor${doctors.length === 1 ? '' : 's'} available`

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Find a doctor"
        title="Doctors you can book."
        description="Search the live directory by name or filter by specialization. Every profile is backed by real availability."
        action={
          <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[10.5px] font-bold text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-aqua pulse-dot" aria-hidden />
            {resultLabel}
          </span>
        }
      />

      <div className="rounded-xl border border-line/85 bg-white p-3.5 shadow-card sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.45fr_0.9fr]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand/60"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search doctors or specialties"
              className="border-transparent bg-paper pl-10 hover:border-line-strong/70 focus:border-brand"
              aria-label="Search doctors"
            />
          </div>
          <div className="relative">
            <SlidersHorizontal
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand/60"
              aria-hidden
            />
            <Select
              value={specialty}
              onChange={(event) => setSpecialty(event.target.value)}
              className="border-transparent bg-paper pl-10 hover:border-line-strong/70 focus:border-brand"
              aria-label="Filter by specialization"
            >
              <option value="">All specializations</option>
              {specialties.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {error ? <ErrorNote message={error} /> : null}

      {doctors === null ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="rounded-xl border border-line/80 bg-white p-5">
              <div className="flex gap-3.5">
                <Skeleton className="h-14 w-14 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2.5">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
              <Skeleton className="mt-5 h-10 w-full" />
            </div>
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="h-5 w-5" aria-hidden />}
          title={term || specialty ? 'No doctor matches that search' : 'No doctors available at the moment'}
          description={
            term || specialty
              ? 'Try a different name or clear the specialization filter.'
              : 'Please check back later.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {doctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      )}
    </div>
  )
}
