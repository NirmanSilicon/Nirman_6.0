import { ArrowRight, BadgeIndianRupee, GraduationCap, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import type { DoctorSummary } from '@shared/api'
import { RatingSummary } from '@/components/domain/DoctorRating'
import { Badge } from '@/components/ui/Badge'
import { buttonClasses } from '@/components/ui/Button'
import { formatCurrency, initials } from '@/lib/format'

export function DoctorCard({
  doctor,
  showHospital = true,
}: {
  doctor: DoctorSummary
  showHospital?: boolean
}) {
  const [imageFailed, setImageFailed] = useState(false)
  useEffect(() => setImageFailed(false), [doctor.picture])

  return (
    <article className="lift group relative flex h-full flex-col overflow-hidden rounded-xl border border-line/85 bg-white p-4 shadow-card hover:border-brand/25">
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-brand to-aqua transition-transform duration-300 group-hover:scale-x-100"
      />
      <div className="flex items-start gap-3">
        {doctor.picture && !imageFailed ? (
          <img
            src={doctor.picture}
            alt={doctor.name}
            className="h-12 w-12 shrink-0 rounded-[10px] border border-line/70 object-cover"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] bg-brand-gradient text-[12px] font-extrabold text-white">
            {initials(doctor.name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[13.5px] font-extrabold tracking-[-0.015em] text-brand-dark">
            {doctor.name}
          </h3>
          <p className="mt-0.5 truncate text-[10px] font-extrabold uppercase tracking-[0.1em] text-brand">
            {doctor.specialization}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <RatingSummary
              average={doctor.ratingAverage}
              count={doctor.ratingCount}
              className="mt-0"
            />
            {doctor.isDemo ? <Badge tone="amber">Demo</Badge> : null}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-1.5 border-y border-line/65 py-3">
        <p className="flex items-center gap-2 text-[10.5px] text-ink-soft">
          <GraduationCap className="h-3.5 w-3.5 shrink-0 text-brand/65" aria-hidden />
          <span className="truncate">
            {doctor.qualification} · {doctor.experienceYears} yrs
          </span>
        </p>
        {showHospital ? (
          <p className="flex items-center gap-2 text-[10.5px] text-ink-soft">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand/65" aria-hidden />
            <span className="truncate">
              {doctor.hospitalName}, {doctor.hospitalLocality}
            </span>
          </p>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="rounded border border-line/70 bg-paper px-1.5 py-0.5 text-[9px] font-bold text-ink-soft">
          {doctor.slotMinutes} min slots
        </span>
        {doctor.roomNumber ? (
          <span className="rounded border border-line/70 bg-paper px-1.5 py-0.5 text-[9px] font-bold text-ink-soft">
            {doctor.roomNumber}
          </span>
        ) : null}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line/60 pt-3.5">
        <span>
          <span className="block text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft/60">
            Consultation
          </span>
          <span className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-extrabold text-brand-dark">
            <BadgeIndianRupee className="h-3.5 w-3.5 text-brand/65" aria-hidden />
            {formatCurrency(doctor.consultationFee)}
          </span>
        </span>
        <Link
          to={`/app/doctors/${doctor.id}`}
          className={buttonClasses({ size: 'sm', variant: 'secondary' })}
        >
          Book
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </article>
  )
}
