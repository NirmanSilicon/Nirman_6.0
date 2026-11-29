import type { ConsultationView } from '@shared/api'

/** Read-only consultation notes, shared by the doctor and patient views. */
export function ConsultationNotes({ consultation }: { consultation: ConsultationView }) {
  const rows: Array<{ label: string; value: string | null }> = [
    { label: 'Chief complaint / symptoms', value: consultation.chiefComplaint },
    { label: 'Clinical observations', value: consultation.clinicalObservations },
    { label: 'Diagnosis', value: consultation.diagnosis },
    { label: 'Treatment / medical advice', value: consultation.treatmentAdvice },
    { label: 'Additional notes', value: consultation.additionalNotes },
  ]
  return (
    <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line/75 bg-line/60 sm:grid-cols-2">
      {rows.map((row, index) => (
        <div
          key={row.label}
          className={
            index === rows.length - 1 && rows.length % 2 === 1 ? 'bg-white px-4 py-3.5 sm:col-span-2' : 'bg-white px-4 py-3.5'
          }
        >
          <dt className="text-[8.5px] font-extrabold uppercase tracking-[0.11em] text-ink-soft/65">
            {row.label}
          </dt>
          <dd className="mt-1.5 whitespace-pre-line text-[11.5px] leading-relaxed text-ink">
            {row.value ?? <span className="text-ink-soft/50">Not recorded</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Read-only prescription table, shared by the doctor and patient views. */
export function PrescriptionTable({ consultation }: { consultation: ConsultationView }) {
  if (consultation.medicines.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-line-strong/70 bg-paper px-4 py-4 text-[10.5px] text-ink-soft">
        No medicines were prescribed in this record.
      </p>
    )
  }
  return (
    <>
      <ul className="space-y-2.5 sm:hidden">
        {consultation.medicines.map((medicine, index) => (
          <li key={medicine.id} className="rounded-lg border border-line/80 bg-white p-3.5">
            <div className="flex items-center gap-2">
              <span className="grid h-5 w-5 place-items-center rounded bg-brand-soft/60 text-[8px] font-extrabold text-brand">
                {String(index + 1).padStart(2, '0')}
              </span>
              <p className="text-[11.5px] font-extrabold text-brand-dark">{medicine.name}</p>
            </div>
            <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line/60 pt-2.5 text-[10px]">
              {[
                { label: 'Dosage', value: medicine.dosage },
                { label: 'Frequency', value: medicine.frequency },
                { label: 'Duration', value: medicine.duration },
                { label: 'Instructions', value: medicine.instructions },
              ].map((row) => (
                <div key={row.label}>
                  <dt className="text-[8px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/60">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 text-ink">{row.value ?? '—'}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-lg border border-line/75 sm:block">
        <table className="w-full min-w-[560px] text-left text-[10.5px]">
          <thead className="border-b border-line/75 bg-paper">
            <tr className="text-[8px] uppercase tracking-[0.1em] text-ink-soft/70">
              <th className="px-3.5 py-2.5 font-extrabold">Medicine</th>
              <th className="px-3.5 py-2.5 font-extrabold">Dosage</th>
              <th className="px-3.5 py-2.5 font-extrabold">Frequency</th>
              <th className="px-3.5 py-2.5 font-extrabold">Duration</th>
              <th className="px-3.5 py-2.5 font-extrabold">Instructions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {consultation.medicines.map((medicine) => (
              <tr key={medicine.id} className="transition-colors hover:bg-mist/30">
                <td className="px-3.5 py-2.5 font-bold text-brand-dark">{medicine.name}</td>
                <td className="px-3.5 py-2.5 text-ink-soft">{medicine.dosage ?? '—'}</td>
                <td className="px-3.5 py-2.5 text-ink-soft">{medicine.frequency ?? '—'}</td>
                <td className="px-3.5 py-2.5 text-ink-soft">{medicine.duration ?? '—'}</td>
                <td className="px-3.5 py-2.5 text-ink-soft">{medicine.instructions ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
