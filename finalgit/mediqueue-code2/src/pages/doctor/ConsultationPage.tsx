import {
  ArrowLeft,
  CalendarCheck2,
  ClipboardList,
  History,
  Pill,
  Plus,
  Save,
  Stethoscope,
  Ticket,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import type { ConsultationRecordResponse, ConsultationView } from '@shared/api'
import { ConsultationNotes, PrescriptionTable } from '@/components/domain/MedicalRecord'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ErrorNote, FullPageLoader } from '@/components/ui/Feedback'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/Layout'
import { StatusPill } from '@/components/ui/StatusPill'
import { ApiError, api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { formatDateLong, formatTime } from '@/lib/format'

interface MedicineDraft {
  key: string
  name: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
}

interface NotesDraft {
  chiefComplaint: string
  clinicalObservations: string
  diagnosis: string
  treatmentAdvice: string
  additionalNotes: string
}

const EMPTY_NOTES: NotesDraft = {
  chiefComplaint: '',
  clinicalObservations: '',
  diagnosis: '',
  treatmentAdvice: '',
  additionalNotes: '',
}

function newMedicine(): MedicineDraft {
  return {
    key: crypto.randomUUID(),
    name: '',
    dosage: '',
    frequency: '',
    duration: '',
    instructions: '',
  }
}

function draftsFrom(consultation: ConsultationView | null): MedicineDraft[] {
  if (!consultation || consultation.medicines.length === 0) return [newMedicine()]
  return consultation.medicines.map((medicine) => ({
    key: medicine.id,
    name: medicine.name,
    dosage: medicine.dosage ?? '',
    frequency: medicine.frequency ?? '',
    duration: medicine.duration ?? '',
    instructions: medicine.instructions ?? '',
  }))
}

function notesFrom(consultation: ConsultationView | null): NotesDraft {
  if (!consultation) return { ...EMPTY_NOTES }
  return {
    chiefComplaint: consultation.chiefComplaint ?? '',
    clinicalObservations: consultation.clinicalObservations ?? '',
    diagnosis: consultation.diagnosis ?? '',
    treatmentAdvice: consultation.treatmentAdvice ?? '',
    additionalNotes: consultation.additionalNotes ?? '',
  }
}

function savedLabel(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const NOTE_FIELDS: Array<{
  key: keyof NotesDraft
  label: string
  placeholder: string
  wide?: boolean
}> = [
  {
    key: 'chiefComplaint',
    label: 'Chief complaint / symptoms',
    placeholder: 'e.g. Fever and sore throat for 3 days',
  },
  {
    key: 'clinicalObservations',
    label: 'Clinical observations',
    placeholder: 'e.g. Temperature 38.2°C, throat congested, no breathing difficulty',
  },
  {
    key: 'diagnosis',
    label: 'Diagnosis',
    placeholder: 'e.g. Acute pharyngitis',
    wide: true,
  },
  {
    key: 'treatmentAdvice',
    label: 'Treatment / medical advice',
    placeholder: 'e.g. Rest, warm fluids, review in 5 days if symptoms persist',
  },
  {
    key: 'additionalNotes',
    label: 'Additional notes',
    placeholder: 'Anything else the patient should know',
    wide: true,
  },
]

export function DoctorConsultationPage() {
  const { appointmentId } = useParams()
  const [record, setRecord] = useState<ConsultationRecordResponse | null>(null)
  const [notes, setNotes] = useState<NotesDraft>({ ...EMPTY_NOTES })
  const [medicines, setMedicines] = useState<MedicineDraft[]>([newMedicine()])
  const [preview, setPreview] = useState<ConsultationView | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!appointmentId) return
    setLoading(true)
    try {
      const response = await api.doctorConsultation(appointmentId)
      setRecord(response)
      setNotes(notesFrom(response.consultation))
      setMedicines(draftsFrom(response.consultation))
      setError(null)
    } catch (cause) {
      setError(
        cause instanceof ApiError ? cause.message : 'Could not load this consultation record',
      )
    } finally {
      setLoading(false)
    }
  }, [appointmentId])

  useEffect(() => {
    void load()
  }, [load])

  function updateMedicine(key: string, patch: Partial<MedicineDraft>) {
    setMedicines((current) =>
      current.map((medicine) => (medicine.key === key ? { ...medicine, ...patch } : medicine)),
    )
  }

  function removeMedicine(key: string) {
    setMedicines((current) => current.filter((medicine) => medicine.key !== key))
  }

  async function save() {
    if (!appointmentId) return
    const filled = medicines.filter((medicine) => medicine.name.trim().length > 0)
    const hasNotes = Object.values(notes).some((value) => value.trim().length > 0)
    if (!hasNotes && filled.length === 0) {
      setError('Add at least one consultation note or one prescribed medicine before saving.')
      return
    }
    setSaving(true)
    setError(null)
    setSavedMessage(null)
    try {
      const response = await api.saveConsultation(appointmentId, {
        ...notes,
        medicines: filled.map((medicine) => ({
          name: medicine.name,
          dosage: medicine.dosage,
          frequency: medicine.frequency,
          duration: medicine.duration,
          instructions: medicine.instructions,
        })),
      })
      setRecord(response)
      setNotes(notesFrom(response.consultation))
      setMedicines(draftsFrom(response.consultation))
      setPreview(null)
      setSavedMessage(
        response.consultation
          ? `Consultation saved — version ${response.consultation.version}. The patient can see it now.`
          : 'Consultation saved successfully.',
      )
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not save this consultation')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <FullPageLoader label="Loading consultation" />

  if (!record) {
    return (
      <div className="space-y-4">
        <Link
          to="/app/doctor"
          className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back to patient queue
        </Link>
        {error ? <ErrorNote message={error} /> : null}
      </div>
    )
  }

  const { appointment } = record
  const isDemoPatient = !record.patientId
  const latest = record.consultation

  return (
    <div className="space-y-5">
      <Link
        to="/app/doctor"
        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-soft transition hover:text-brand"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        Back to patient queue
      </Link>

      <PageHeader
        eyebrow="Doctor workspace"
        title="Consultation & prescription."
        description="Written against this appointment and delivered to the patient’s medical records."
        action={
          latest ? (
            <Badge tone="mint">Version {latest.version} · latest</Badge>
          ) : (
            <Badge tone="outline">Not saved yet</Badge>
          )
        }
      />

      <section className="bg-ticket-gradient relative overflow-hidden rounded-xl border border-white/10 text-white shadow-card">
        <div aria-hidden className="rule-grid absolute inset-0 opacity-25" />
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.06] text-aqua">
              <UserRound className="h-3.5 w-3.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-extrabold text-white">{appointment.patientName}</p>
              <p className="text-[8.5px] text-white/40">
                Patient ID: {record.patientId ? record.patientId.slice(0, 8) : 'demo entry'}
              </p>
            </div>
          </div>
          <StatusPill status={appointment.status} />
        </div>

        <div className="relative grid grid-cols-2 divide-x divide-white/10 sm:grid-cols-3">
          <div className="px-4 py-3 sm:px-5">
            <p className="flex items-center gap-1 text-[8px] font-extrabold uppercase tracking-[0.12em] text-white/38">
              <CalendarCheck2 className="h-2.5 w-2.5" aria-hidden />
              Appointment
            </p>
            <p className="mt-1 text-[10.5px] font-bold text-white/85">
              {formatDateLong(appointment.appointmentDate)}
            </p>
            <p className="text-[9px] text-white/45">{formatTime(appointment.slotTime)}</p>
          </div>
          <div className="px-4 py-3 sm:px-5">
            <p className="flex items-center gap-1 text-[8px] font-extrabold uppercase tracking-[0.12em] text-white/38">
              <Ticket className="h-2.5 w-2.5" aria-hidden />
              Queue token
            </p>
            <p className="mt-1 text-[1.2rem] font-extrabold leading-none tabular-nums text-aqua">
              #{String(appointment.tokenNo).padStart(2, '0')}
            </p>
            <p className="text-[9px] text-white/45">{appointment.hospitalName}</p>
          </div>
          <div className="col-span-2 border-t border-white/10 px-4 py-3 sm:col-span-1 sm:border-0 sm:px-5">
            <p className="flex items-center gap-1 text-[8px] font-extrabold uppercase tracking-[0.12em] text-white/38">
              <Stethoscope className="h-2.5 w-2.5" aria-hidden />
              Consulting doctor
            </p>
            <p className="mt-1 truncate text-[10.5px] font-bold text-white/85">
              {latest?.doctorName ?? appointment.doctorName}
            </p>
            <p className="truncate text-[9px] text-white/45">
              {latest?.specialization ?? appointment.specialization}
            </p>
          </div>
        </div>
      </section>

      {error ? <ErrorNote message={error} /> : null}

      {savedMessage ? (
        <div
          className="animate-rise flex items-start gap-2 rounded-lg border border-emerald-200/75 bg-emerald-50 px-3.5 py-3 text-[10.5px] font-semibold leading-relaxed text-emerald-700"
          role="status"
        >
          <Save className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          {savedMessage}
        </div>
      ) : null}

      {isDemoPatient ? (
        <Card className="p-5">
          <p className="text-[12px] font-extrabold text-brand-dark">Demo queue entry</p>
          <p className="mt-1 text-[10.5px] leading-relaxed text-ink-soft">
            This token belongs to a fictional demo patient with no MediQueue account, so there is no
            patient dashboard to deliver a record to. Open a real patient’s appointment from the
            queue to write consultation notes.
          </p>
        </Card>
      ) : (
        <>
          {preview ? (
            <Card className="animate-rise overflow-hidden border-brand/20">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/75 bg-brand-soft/35 px-4 py-3.5">
                <div>
                  <p className="text-[11.5px] font-extrabold text-brand-dark">
                    Viewing version {preview.version}
                    {preview.isLatest ? ' · latest' : ' · superseded'}
                  </p>
                  <p className="mt-0.5 text-[9px] text-ink-soft">Saved {savedLabel(preview.createdAt)}</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setPreview(null)}>
                  Close preview
                </Button>
              </div>
              <div className="space-y-4 p-4 sm:p-5">
                <ConsultationNotes consultation={preview} />
                <PrescriptionTable consultation={preview} />
              </div>
            </Card>
          ) : null}

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/75 bg-paper px-4 py-3.5 sm:px-5">
              <CardHeader
                icon={<ClipboardList className="h-4 w-4" aria-hidden />}
                title="Consultation notes"
                description="Write what you observed and decided in this visit."
              />
              <span className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/65">
                5 fields
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-2 sm:p-5">
              {NOTE_FIELDS.map((field) => (
                <Field
                  key={field.key}
                  label={field.label}
                  htmlFor={`note-${field.key}`}
                  className={field.wide ? 'sm:col-span-2' : undefined}
                >
                  <Textarea
                    id={`note-${field.key}`}
                    value={notes[field.key]}
                    placeholder={field.placeholder}
                    onChange={(event) =>
                      setNotes((current) => ({ ...current, [field.key]: event.target.value }))
                    }
                    className={field.wide ? 'min-h-[72px]' : 'min-h-[84px]'}
                  />
                </Field>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/75 bg-paper px-4 py-3.5 sm:px-5">
              <CardHeader
                icon={<Pill className="h-4 w-4" aria-hidden />}
                title="Prescribed medicines"
                description="Enter every medicine yourself. Nothing is suggested automatically."
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setMedicines((current) => [...current, newMedicine()])}
              >
                <Plus className="h-3 w-3" aria-hidden />
                Add medicine
              </Button>
            </div>

            {medicines.length === 0 ? (
              <p className="m-4 rounded-lg border border-dashed border-line-strong/70 bg-paper px-4 py-6 text-center text-[10.5px] text-ink-soft sm:m-5">
                No medicines added. Use “Add medicine” if this visit needs a prescription.
              </p>
            ) : (
              <div className="divide-y divide-line/60">
                {medicines.map((medicine, index) => (
                  <div key={medicine.key} className="p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="grid h-6 w-6 place-items-center rounded bg-brand-soft/65 text-[8.5px] font-extrabold text-brand">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <p className="text-[9.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft">
                          Medicine {index + 1}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMedicine(medicine.key)}
                        aria-label={`Remove medicine ${index + 1}`}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[9px] font-bold text-ink-soft/60 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="Medicine name" htmlFor={`med-name-${medicine.key}`}>
                        <Input
                          id={`med-name-${medicine.key}`}
                          value={medicine.name}
                          placeholder="e.g. Amoxicillin"
                          onChange={(event) =>
                            updateMedicine(medicine.key, { name: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Dosage" htmlFor={`med-dosage-${medicine.key}`}>
                        <Input
                          id={`med-dosage-${medicine.key}`}
                          value={medicine.dosage}
                          placeholder="e.g. 500 mg"
                          onChange={(event) =>
                            updateMedicine(medicine.key, { dosage: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Frequency" htmlFor={`med-frequency-${medicine.key}`}>
                        <Input
                          id={`med-frequency-${medicine.key}`}
                          value={medicine.frequency}
                          placeholder="e.g. twice daily"
                          onChange={(event) =>
                            updateMedicine(medicine.key, { frequency: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Duration" htmlFor={`med-duration-${medicine.key}`}>
                        <Input
                          id={`med-duration-${medicine.key}`}
                          value={medicine.duration}
                          placeholder="e.g. 5 days"
                          onChange={(event) =>
                            updateMedicine(medicine.key, { duration: event.target.value })
                          }
                        />
                      </Field>
                      <Field
                        label="Instructions"
                        htmlFor={`med-instructions-${medicine.key}`}
                        className="sm:col-span-2"
                      >
                        <Input
                          id={`med-instructions-${medicine.key}`}
                          value={medicine.instructions}
                          placeholder="e.g. after food"
                          onChange={(event) =>
                            updateMedicine(medicine.key, { instructions: event.target.value })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-line/75 bg-paper px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-[9px] leading-relaxed text-ink-soft">
                Saving creates version {(latest?.version ?? 0) + 1}. Earlier versions stay available
                below; the patient sees only the latest.
              </p>
              <Button onClick={() => void save()} disabled={saving} size="sm" className="shrink-0">
                <Save className="h-3 w-3" aria-hidden />
                {saving ? 'Saving…' : 'Save consultation'}
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/75 bg-paper px-4 py-3.5 sm:px-5">
              <CardHeader
                icon={<History className="h-4 w-4" aria-hidden />}
                title="Previous records"
                description="Every save is kept with its version number."
              />
              <span className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/65">
                {record.history.length} version{record.history.length === 1 ? '' : 's'}
              </span>
            </div>
            {record.history.length === 0 ? (
              <p className="px-4 py-4 text-[10.5px] text-ink-soft sm:px-5">
                Nothing saved for this appointment yet.
              </p>
            ) : (
              <ul className="divide-y divide-line/60">
                {record.history.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-mist/20 sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-7 w-7 place-items-center rounded-md border border-line/75 bg-paper text-[8px] font-extrabold text-brand">
                        v{entry.version}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-[11px] font-extrabold text-brand-dark">
                          Version {entry.version}
                          {entry.isLatest ? (
                            <span className="rounded border border-emerald-200/70 bg-emerald-50 px-1.5 py-0.5 text-[7.5px] font-extrabold uppercase tracking-[0.08em] text-emerald-700">
                              Latest
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-[9px] text-ink-soft">
                          {savedLabel(entry.createdAt)} · {entry.medicines.length} medicine
                          {entry.medicines.length === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPreview(entry)}
                      className={cn(preview?.id === entry.id && 'border-brand/40')}
                    >
                      View
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
