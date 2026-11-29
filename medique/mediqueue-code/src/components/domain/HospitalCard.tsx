import { ArrowUpRight, Building2, MapPin, Navigation, Stethoscope } from 'lucide-react'
import { Link } from 'react-router-dom'

import type { HospitalSummary } from '@shared/api'
import { buttonClasses } from '@/components/ui/Button'
import { formatAddress, formatDistance } from '@/lib/format'

export function HospitalCard({ hospital }: { hospital: HospitalSummary }) {
  return (
    <article className="lift group relative flex h-full flex-col overflow-hidden rounded-xl border border-line/85 bg-white p-4 shadow-card hover:border-brand/25">
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-[2px] origin-top scale-y-0 bg-brand transition-transform duration-300 group-hover:scale-y-100"
      />
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-brand/10 bg-brand-soft/70 text-brand">
          <Building2 className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[13.5px] font-extrabold leading-snug tracking-[-0.015em] text-brand-dark">
            {hospital.name}
          </h3>
          {hospital.tagline ? (
            <p className="mt-0.5 line-clamp-1 text-[10px] text-ink-soft">{hospital.tagline}</p>
          ) : null}
        </div>
        {hospital.distanceKm !== null ? (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200/70 bg-emerald-50 px-1.5 py-1 text-[8.5px] font-extrabold uppercase tracking-[0.04em] text-emerald-700"
            title="Approximate distance from your location"
          >
            <Navigation className="h-2.5 w-2.5" aria-hidden />
            {formatDistance(hospital.distanceKm)}
          </span>
        ) : null}
      </div>

      <p className="mt-3 flex items-start gap-2 border-y border-line/65 py-2.5 text-[10.5px] leading-relaxed text-ink-soft">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand/65" aria-hidden />
        <span className="line-clamp-2">
          {formatAddress([
            hospital.addressLine,
            hospital.locality,
            hospital.city,
            hospital.state,
          ])}
          {hospital.pincode ? ` ${hospital.pincode}` : ''}
        </span>
      </p>

      <div className="mt-3 flex flex-wrap gap-1">
        {hospital.specialties.slice(0, 4).map((specialty) => (
          <span
            key={specialty}
            className="rounded border border-line/70 bg-paper px-1.5 py-0.5 text-[9px] font-bold text-ink-soft"
          >
            {specialty}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line/60 pt-3.5">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-ink-soft">
          <Stethoscope className="h-3.5 w-3.5 text-brand/65" aria-hidden />
          {hospital.doctorCount} doctor{hospital.doctorCount === 1 ? '' : 's'}
        </span>
        <Link
          to={`/app/hospitals/${hospital.id}`}
          className={buttonClasses({ size: 'sm', variant: 'secondary' })}
        >
          View
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </article>
  )
}
