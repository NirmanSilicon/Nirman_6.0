import {
  ArrowLeft,
  CalendarCheck2,
  ClipboardList,
  Lock,
  Pill,
  Stethoscope,
  Ticket,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import type { ConsultationView } from '@shared/api'
import { ConsultationNotes, PrescriptionTable } from '@/components/domain/MedicalRecord'
import { Card, CardHeader } from '@/components/ui/Card'
import { ErrorNote, FullPageLoader } from '@/components/ui/Feedback'
import { api } from '@/lib/api'
import { formatDateLong, formatTime } from '@/lib/format'

function savedLabel(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function MedicalRecordPage() {
  const { recordId } = useParams()
  const [record, setRecord] = useState<ConsultationView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!recordId) return
    let active = true
    setLoading(true)
    api
      .medicalRecord(recordId)
      .then((response) => {
        if (!active) return
        setRecord(response.consultation)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof Error ? cause.message : 'Could not load this medical record')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [recordId])

  if (loading) return <FullPageLoader label="Loading medical record" />

  if (!record) {
    return (
      <div className="space-y-4">
        <Link to="/app" className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-brand">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back to dashboard
        </Link>
        <ErrorNote message={error ?? 'This medical record is not available'} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link
        to="/app"
        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-soft transition hover:text-brand"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        Back to dashboard
      </Link>

      <section className="bg-ticket-gradient relative overflow-hidden rounded-2xl border border-white/10 text-white shadow-lift">
        <div aria-hidden className="rule-grid absolute inset-0 opacity-30" />
        <div aria-hidden className="absolute -right-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative flex flex-col justify-between gap-6 p-5 sm:flex-row sm:items-end sm:p-7">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.18em] text-aqua">
              <ClipboardList className="h-3.5 w-3.5" aria-hidden />
              Consultation record
            </span>
            <h1 className="mt-3 font-display text-[2.2rem] leading-[0.98] text-white sm:text-[2.8rem]">
              {record.doctorName}
            </h1>
            <p className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.13em] text-aqua/80">
              {record.specialization}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10.5px] text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck2 className="h-3.5 w-3.5 text-aqua/70" aria-hidden />
                {formatDateLong(record.appointmentDate)} · {formatTime(record.slotTime)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Stethoscope className="h-3.5 w-3.5 text-aqua/70" aria-hidden />
                Patient: {record.patientName}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-5 rounded-xl border border-white/15 bg-white/[0.07] px-4 py-3 backdrop-blur-sm">
            <div>
              <p className="text-[8px] font-extrabold uppercase tracking-[0.14em] text-white/38">
                Queue token
              </p>
              <p className="mt-1 text-[2.6rem] font-extrabold leading-none tabular-nums text-white">
                {String(record.tokenNo).padStart(2, '0')}
              </p>
            </div>
            <span className="h-10 w-px bg-white/12" />
            <div>
              <p className="flex items-center gap-1 text-[8px] font-extrabold uppercase tracking-[0.12em] text-white/38">
                <Ticket className="h-2.5 w-2.5" aria-hidden />
                Record
              </p>
              <p className="mt-1 text-[12px] font-extrabold text-aqua">v{record.version}</p>
              <p className="mt-0.5 text-[8px] text-white/35">Latest saved</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="p-5 sm:p-6">
          <CardHeader
            icon={<ClipboardList className="h-4 w-4" aria-hidden />}
            title="Consultation details"
            description="Written by your doctor during this visit."
          />
          <div className="mt-4">
            <ConsultationNotes consultation={record} />
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-brand-dark">
              Record details
            </h2>
            <dl className="mt-3 space-y-3 text-[10.5px]">
              <div>
                <dt className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/60">
                  Patient
                </dt>
                <dd className="mt-1 font-bold text-ink">{record.patientName}</dd>
              </div>
              <div>
                <dt className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/60">
                  Doctor
                </dt>
                <dd className="mt-1 font-bold text-ink">{record.doctorName}</dd>
              </div>
              <div>
                <dt className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/60">
                  Saved
                </dt>
                <dd className="mt-1 font-bold leading-relaxed text-ink">{savedLabel(record.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/60">
                  Version
                </dt>
                <dd className="mt-1 font-bold text-ink">Version {record.version}</dd>
              </div>
            </dl>
            <p className="mt-4 flex items-start gap-2 border-t border-line/70 pt-3.5 text-[9px] leading-relaxed text-ink-soft">
              <Lock className="mt-0.5 h-3 w-3 shrink-0 text-aqua" aria-hidden />
              Private to your account and the doctor who wrote it.
            </p>
          </Card>

          <div className="rounded-xl border border-brand/12 bg-brand-soft/45 p-4">
            <p className="text-[10px] font-extrabold text-brand-dark">A note on your record</p>
            <p className="mt-1 text-[9.5px] leading-relaxed text-ink-soft">
              This record reflects the visit as saved by your doctor. It does not replace emergency
              care or a follow-up consultation.
            </p>
          </div>
        </div>
      </div>

      <Card className="p-5 sm:p-6">
        <CardHeader
          icon={<Pill className="h-4 w-4" aria-hidden />}
          title="Prescribed medicines"
          description="Take these exactly as your doctor advised."
        />
        <div className="mt-4">
          <PrescriptionTable consultation={record} />
        </div>
      </Card>
    </div>
  )
}
