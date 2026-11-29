import { ArrowLeft, ChevronDown, Headset, LifeBuoy, Mail, Phone, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Logo } from '@/components/layout/Logo'
import { buttonClasses } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

const SUPPORT_EMAIL = 'support.mediqueue@gmail.com'
const SUPPORT_PHONE_DISPLAY = '+91 98765 43210'
const SUPPORT_PHONE_LINK = '+919876543210'

const FAQS = [
  {
    question: 'How can I book an appointment?',
    answer:
      'Choose the Patient option on the home page, sign in, then browse doctors or search by name, specialty or hospital. Open a doctor profile, pick an available date and time slot, and confirm — your queue token is created with the booking.',
  },
  {
    question: 'How can I check my queue token?',
    answer:
      'Open My Appointments from your patient dashboard. Each booking shows its token number, the doctor, the date and time, how many patients are ahead of you, and the current status of your visit.',
  },
  {
    question: 'How can I cancel an appointment?',
    answer:
      'Go to My Appointments, open the booking you want to cancel and use the cancel option. The slot is released for other patients, and a cancelled token is never reissued to someone else.',
  },
  {
    question: 'How can doctors manage their patient queue?',
    answer:
      'Doctors sign in with the Doctor option and open their workspace. From there they see every token for the day, call the next patient, start the consultation, mark a visit complete or record a no-show — the patient’s appointment page updates immediately.',
  },
]

export function HelpPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-aqua/8 blur-3xl" />
        <div className="absolute -right-28 top-[28rem] h-80 w-80 rounded-full bg-brand/6 blur-3xl" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-[76rem] items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <Logo />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/70 px-3 py-2 text-[11.5px] font-bold text-ink-soft transition hover:border-brand/30 hover:text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back home
        </Link>
      </header>

      <main className="page-enter relative z-10 mx-auto w-full max-w-[76rem] px-4 pb-16 pt-4 sm:px-6 lg:px-8 lg:pb-24">
        <section className="bg-deep-gradient relative overflow-hidden rounded-2xl border border-white/10 p-6 text-white shadow-[0_40px_90px_-50px_rgba(16,42,67,0.8)] sm:p-9 lg:p-12">
          <div aria-hidden className="rule-grid absolute inset-0 opacity-35" />
          <div aria-hidden className="absolute -right-28 -top-24 h-80 w-80 rounded-full border border-white/[0.08]" />
          <div aria-hidden className="absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-aqua/12 blur-3xl" />

          <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-[1fr_0.82fr] lg:items-center">
            <div>
              <p className="eyebrow text-aqua">MediQueue care desk</p>
              <h1 className="mt-4 max-w-xl font-display text-[3rem] leading-[0.94] text-white sm:text-[4rem]">
                How can we
                <br />
                <span className="italic text-aqua">help you?</span>
              </h1>
              <p className="mt-5 max-w-md text-[12.5px] leading-relaxed text-white/62">
                Questions about a booking, a queue token, or your account? Reach the support team
                directly, or start with the answers below.
              </p>
              <p className="mt-6 inline-flex items-center gap-2 border-t border-white/10 pt-4 text-[10px] font-bold uppercase tracking-[0.12em] text-white/40">
                <ShieldCheck className="h-3.5 w-3.5 text-aqua/80" aria-hidden />
                Support for patients and clinicians
              </p>
            </div>

            <div className="space-y-2.5">
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.055] p-4 transition hover:border-aqua/30 hover:bg-white/[0.08]"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.06] text-aqua">
                  <Mail className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[9px] font-extrabold uppercase tracking-[0.15em] text-white/40">
                    Email support
                  </span>
                  <span className="mt-1 block break-all text-[12px] font-bold text-white">
                    {SUPPORT_EMAIL}
                  </span>
                </span>
                <span aria-hidden className="text-white/30 transition-transform group-hover:translate-x-0.5">→</span>
              </a>

              <a
                href={`tel:${SUPPORT_PHONE_LINK}`}
                className="group flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.055] p-4 transition hover:border-aqua/30 hover:bg-white/[0.08]"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.06] text-aqua">
                  <Phone className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[9px] font-extrabold uppercase tracking-[0.15em] text-white/40">
                    Customer care
                  </span>
                  <span className="mt-1 block text-[12px] font-bold text-white">
                    {SUPPORT_PHONE_DISPLAY}
                  </span>
                </span>
                <span aria-hidden className="text-white/30 transition-transform group-hover:translate-x-0.5">→</span>
              </a>

              <p className="px-1 pt-1 text-[9px] font-semibold text-white/30">
                Demo contact details for this preview.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-[0.62fr_1.38fr] lg:gap-14" aria-labelledby="faq-heading">
          <div className="lg:sticky lg:top-8 lg:self-start">
            <span className="grid h-10 w-10 place-items-center rounded-lg border border-brand/10 bg-brand-soft/65 text-brand">
              <LifeBuoy className="h-4 w-4" aria-hidden />
            </span>
            <h2 id="faq-heading" className="mt-4 font-display text-[2.4rem] leading-none text-brand-dark">
              Common questions,
              <br />
              answered plainly.
            </h2>
            <p className="mt-4 max-w-xs text-[12px] leading-relaxed text-ink-soft">
              The essentials about booking, queue tokens and the doctor workspace.
            </p>

            <div className="mt-7 rounded-xl border border-line/80 bg-white/80 p-4 shadow-card">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-soft text-brand">
                  <Headset className="h-3.5 w-3.5" aria-hidden />
                </span>
                <p className="text-[11.5px] font-extrabold text-brand-dark">Still stuck?</p>
              </div>
              <p className="mt-2 text-[10.5px] leading-relaxed text-ink-soft">
                Include the email on your account and the appointment date so the team can find the
                right record.
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="mt-3 inline-flex items-center gap-1.5 text-[10.5px] font-bold text-brand"
              >
                Message the care desk
                <span aria-hidden>→</span>
              </a>
            </div>
          </div>

          <div className="border-t border-line/80">
            {FAQS.map((faq, index) => {
              const open = openFaq === index
              return (
                <div key={faq.question} className="border-b border-line/80">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : index)}
                    aria-expanded={open}
                    className="group flex w-full cursor-pointer items-start gap-4 py-5 text-left text-[13px] font-extrabold text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                  >
                    <span className="mt-0.5 font-display text-[1rem] leading-none text-brand/40">
                      0{index + 1}
                    </span>
                    <span className="flex-1 leading-relaxed">{faq.question}</span>
                    <span
                      className={cn(
                        'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border bg-white text-brand transition-all duration-300',
                        open
                          ? 'rotate-180 border-brand/20 bg-brand-soft'
                          : 'border-line group-hover:border-brand/25',
                      )}
                    >
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden />
                    </span>
                  </button>
                  <div
                    className={cn(
                      'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
                      open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-5 pl-8 pr-10 text-[12px] leading-relaxed text-ink-soft">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-line/70 pt-6 sm:flex-row sm:items-center">
          <p className="text-[10.5px] text-ink-soft">
            MediQueue support · only the contact details above are used for this preview.
          </p>
          <Link to="/" className={buttonClasses({ size: 'sm', variant: 'secondary' })}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Back home
          </Link>
        </div>
      </main>
    </div>
  )
}
