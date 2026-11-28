import { ArrowLeft, Building2, Info, MapPin, Navigation, Phone, Stethoscope } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import type { HospitalDetail } from '@shared/api'
import { DoctorCard } from '@/components/domain/DoctorCard'
import { MapPanel } from '@/components/domain/MapPanel'
import { buttonClasses } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorNote, FullPageLoader } from '@/components/ui/Feedback'
import { api } from '@/lib/api'
import { formatAddress } from '@/lib/format'

export function HospitalDetailPage() {
  const { hospitalId } = useParams()
  const [hospital, setHospital] = useState<HospitalDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!hospitalId) return
    let cancelled = false
    setLoading(true)
    api
      .hospital(hospitalId)
      .then((response) => {
        if (!cancelled) {
          setHospital(response.hospital)
          setError(null)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Could not load this hospital')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [hospitalId])

  if (loading) return <FullPageLoader label="Loading hospital" />

  if (error || !hospital) {
    return (
      <div className="space-y-4">
        <Link to="/app/care" className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-brand">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back to find care
        </Link>
        <ErrorNote message={error ?? 'Hospital not found'} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link
        to="/app/care"
        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-soft transition hover:text-brand"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        Back to find care
      </Link>

      <section className="bg-deep-gradient relative overflow-hidden rounded-2xl border border-white/10 p-5 text-white shadow-[0_30px_70px_-44px_rgba(16,42,67,0.8)] sm:p-7">
        <div aria-hidden className="rule-grid absolute inset-0 opacity-35" />
        <div aria-hidden className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.06] px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.14em] text-aqua">
              <Building2 className="h-3 w-3" aria-hidden />
              Hospital profile
            </span>
            <h1 className="mt-4 max-w-2xl font-display text-[2.35rem] leading-[0.98] text-white sm:text-[3rem]">
              {hospital.name}
            </h1>
            {hospital.tagline ? (
              <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-white/58">
                {hospital.tagline}
              </p>
            ) : null}

            <div className="mt-6 grid gap-2.5 text-[11px] text-white/65 sm:grid-cols-2">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aqua" aria-hidden />
                <span>
                  {formatAddress([
                    hospital.addressLine,
                    hospital.locality,
                    hospital.city,
                    hospital.state,
                  ])}
                  {hospital.pincode ? ` ${hospital.pincode}` : ''}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-aqua" aria-hidden />
                {hospital.phone ?? 'Phone not listed'}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {hospital.specialties.map((specialty) => (
                <span
                  key={specialty}
                  className="rounded border border-white/10 bg-white/[0.05] px-2 py-1 text-[9px] font-semibold text-white/60"
                >
                  {specialty}
                </span>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4 rounded-xl border border-white/10 bg-white/[0.055] px-4 py-3 backdrop-blur-sm">
            <div>
              <p className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-white/38">
                Doctors
              </p>
              <p className="mt-1 text-[1.8rem] font-extrabold leading-none tabular-nums text-white">
                {hospital.doctorCount}
              </p>
            </div>
            <span className="h-9 w-px bg-white/10" />
            <div>
              <p className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-white/38">
                Specialties
              </p>
              <p className="mt-1 text-[1.8rem] font-extrabold leading-none tabular-nums text-white">
                {hospital.specialties.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.16fr_0.84fr]">
        <div>
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-line/70 pb-3">
            <h2 className="flex items-center gap-2 text-[12.5px] font-extrabold text-brand-dark">
              <Stethoscope className="h-4 w-4 text-brand" aria-hidden />
              Doctors at this hospital
            </h2>
            <span className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-soft">
              {hospital.doctors.length} listed
            </span>
          </div>
          {hospital.doctors.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-5 w-5" aria-hidden />}
              title="No doctors listed yet"
              description="Doctors will appear here once they register with this hospital."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {hospital.doctors.map((doctor) => (
                <DoctorCard key={doctor.id} doctor={doctor} showHospital={false} />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Card className="overflow-hidden p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[12.5px] font-extrabold text-brand-dark">Location</h2>
              {hospital.locationVerified ? (
                <span className="rounded border border-emerald-200/70 bg-emerald-50 px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.06em] text-emerald-700">
                  Verified
                </span>
              ) : null}
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-ink-soft">
              {formatAddress([hospital.locality, hospital.city])}
              {hospital.pincode ? ` ${hospital.pincode}` : ''}
            </p>
            {hospital.locationVerified ? (
              <>
                <div className="mt-3 overflow-hidden rounded-lg border border-line/70">
                  <MapPanel
                    latitude={hospital.latitude}
                    longitude={hospital.longitude}
                    name={hospital.name}
                    height={230}
                  />
                </div>
                <a
                  href={
                    hospital.mapsUrl ??
                    `https://www.google.com/maps/dir/?api=1&destination=${hospital.latitude},${hospital.longitude}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClasses({ size: 'sm', variant: 'secondary', className: 'mt-3' })}
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden />
                  Get directions
                </a>
              </>
            ) : (
              <p className="mt-3 rounded-lg border border-line/70 bg-paper px-3 py-3 text-[10.5px] leading-relaxed text-ink-soft">
                Exact street address and directions for this hospital are being verified and will
                be published here once confirmed.
              </p>
            )}
          </Card>

          {hospital.about ? (
            <Card className="p-5">
              <h2 className="flex items-center gap-2 text-[12.5px] font-extrabold text-brand-dark">
                <Info className="h-4 w-4 text-brand" aria-hidden />
                About this hospital
              </h2>
              <p className="mt-2 text-[10.5px] leading-relaxed text-ink-soft">{hospital.about}</p>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  )
}
