import { Building2, Loader2, LocateFixed, Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'

import type { HospitalSort, HospitalSummary, Specialty } from '@shared/api'
import { HospitalCard } from '@/components/domain/HospitalCard'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorNote, Skeleton } from '@/components/ui/Feedback'
import { Input, Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/Layout'
import { useGeolocation } from '@/hooks/useGeolocation'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'

const SORT_OPTIONS: { value: HospitalSort; label: string }[] = [
  { value: 'distance', label: 'Nearest' },
  { value: 'name', label: 'A–Z' },
]

export function FindCarePage() {
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [hospitals, setHospitals] = useState<HospitalSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Defaults to nearest-first, which only takes effect once a location exists.
  const [sortMode, setSortMode] = useState<HospitalSort>('distance')
  const { status: geoStatus, location, locate, clear } = useGeolocation()

  const latitude = location?.lat
  const longitude = location?.lng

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
    setHospitals(null)
    api
      .hospitals({
        q: term || undefined,
        specialty: specialty || undefined,
        lat: latitude,
        lng: longitude,
        sort: location ? sortMode : undefined,
      })
      .then((response) => {
        if (!cancelled) {
          setHospitals(response.hospitals)
          setError(null)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setHospitals([])
          setError(cause instanceof Error ? cause.message : 'Could not load hospitals')
        }
      })
    return () => {
      cancelled = true
    }
  }, [term, specialty, latitude, longitude, sortMode, location])

  const sortedByDistance = location !== null && sortMode === 'distance'
  const resultLabel =
    hospitals === null
      ? 'Searching nearby care'
      : `${hospitals.length} hospital${hospitals.length === 1 ? '' : 's'} found`

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Find care"
        title="Hospitals near you."
        description="Search by hospital name, locality, address or PIN code. Share your location only if you want the nearest hospital first."
        action={
          <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[10.5px] font-bold text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-aqua pulse-dot" aria-hidden />
            {resultLabel}
            {sortedByDistance ? <span className="text-brand">· nearest</span> : null}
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
              placeholder="Search hospitals, locality or PIN"
              className="border-transparent bg-paper pl-10 hover:border-line-strong/70 focus:border-brand"
              aria-label="Search hospitals"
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
              aria-label="Filter by specialty"
            >
              <option value="">All specialties</option>
              {specialties.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line/65 pt-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={locate}
            disabled={geoStatus === 'locating'}
            aria-busy={geoStatus === 'locating'}
          >
            {geoStatus === 'locating' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" aria-hidden />
            )}
            {geoStatus === 'locating'
              ? 'Finding you…'
              : location
                ? 'Update location'
                : 'Use my location'}
          </Button>

          {location ? (
            <>
              <div
                className="flex items-center gap-0.5 rounded-lg border border-line bg-paper p-0.5"
                role="group"
                aria-label="Sort hospitals"
              >
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSortMode(option.value)}
                    aria-pressed={sortMode === option.value}
                    className={cn(
                      'rounded-md px-2.5 py-1.5 text-[10px] font-bold transition',
                      sortMode === option.value
                        ? 'bg-white text-brand shadow-[0_1px_3px_rgba(16,42,67,0.1)]'
                        : 'text-ink-soft hover:text-brand',
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-ink-soft">
                Approximate location (±{location.accuracyMeters} m)
              </span>
              <button
                type="button"
                onClick={clear}
                className="ml-auto text-[10px] font-bold text-ink-soft transition hover:text-brand"
              >
                Clear location
              </button>
            </>
          ) : (
            <p className="text-[10px] leading-relaxed text-ink-soft">
              Optional. Coordinates stay in this tab and are used only to estimate distance.
            </p>
          )}
        </div>

        {geoStatus === 'denied' || geoStatus === 'unavailable' ? (
          <p className="mt-3 rounded-lg border border-amber-200/70 bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-800">
            {geoStatus === 'denied'
              ? 'Location permission was blocked, so hospitals stay sorted A–Z. Re-enable location for this site to sort by distance.'
              : 'Your browser could not provide a location. Showing hospitals sorted A–Z.'}
          </p>
        ) : null}
      </div>

      {error ? <ErrorNote message={error} /> : null}

      {hospitals === null ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="rounded-xl border border-line/80 bg-white p-4">
              <div className="flex gap-3">
                <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
              <Skeleton className="mt-4 h-14 w-full" />
            </div>
          ))}
        </div>
      ) : hospitals.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" aria-hidden />}
          title={
            term || specialty ? 'No hospital matches that search' : 'No hospitals available at the moment'
          }
          description={
            term || specialty
              ? 'Try a different locality or clear the specialty filter.'
              : 'Please check back later.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {hospitals.map((hospital) => (
            <HospitalCard key={hospital.id} hospital={hospital} />
          ))}
        </div>
      )}
    </div>
  )
}
