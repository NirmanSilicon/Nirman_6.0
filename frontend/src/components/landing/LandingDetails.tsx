import React, { useState } from 'react';
import { motion } from 'motion/react';
import { InteractiveCard } from './InteractiveCard';

type BandCode = 'P10' | 'P50' | 'P90';

const CORRIDOR_SIGNALS: { label: string; linkedBand: BandCode }[] = [
  { label: 'Sectional running speeds & weather drag', linkedBand: 'P50' },
  { label: 'Projected overtakes & inferred freight congestion', linkedBand: 'P90' },
  { label: 'Built-in timetable recovery buffers', linkedBand: 'P10' },
];

const PREDICTION_BANDS: {
  code: BandCode;
  label: string;
  badgeClass: string;
  activeRowClass: string;
  dotColor: string;
}[] = [
  {
    code: 'P10',
    label: 'Earlier possible arrival',
    badgeClass: 'text-[#3B6790] bg-[#E6F1FD] border-[#C5DDF9]',
    activeRowClass: 'bg-[#EFF6FF] border-[#C5DDF9]',
    dotColor: 'bg-[#7FB3EB]',
  },
  {
    code: 'P50',
    label: 'Most likely arrival',
    badgeClass: 'text-[#5B4B8A] bg-[#EDE9FE] border-[#D6CCFC]',
    activeRowClass: 'bg-[#F3F0FF] border-[#D6CCFC]',
    dotColor: 'bg-[#A793F4]',
  },
  {
    code: 'P90',
    label: 'Later possible arrival',
    badgeClass: 'text-[#8B4A6B] bg-[#FCE7F3] border-[#F7CBE2]',
    activeRowClass: 'bg-[#FFF5FA] border-[#F7CBE2]',
    dotColor: 'bg-[#E598BF]',
  },
];

const OPERATIONAL_CAPABILITIES = [
  {
    index: '01',
    title: 'Timetable recovery buffers',
    bullets: [
      'Major terminals and approach blocks often carry built-in recovery slack in printed timetables.',
      'Accounting for remaining buffer time separates delays a train may absorb from delays that carry forward.',
    ],
  },
  {
    index: '02',
    title: 'Early-junction connection rescue',
    bullets: [
      'Identifies when projected arrival timing puts an onward transfer at risk.',
      'Checks whether deboarding at an earlier suitable junction for a cab or bus transfer can reach the destination sooner when road routing data is available.',
    ],
  },
  {
    index: '03',
    title: 'Safe-Boarding Rule',
    bullets: [
      'Alternative transfer guidance applies only once a passenger is already on board.',
      'Pre-boarding predictions never encourage travellers to arrive late at their origin station.',
    ],
  },
] as const;

export const LandingDetails: React.FC = () => {
  const [activeCause, setActiveCause] = useState<'loop' | 'freight' | null>(null);
  const [activeBand, setActiveBand] = useState<BandCode>('P50');
  const [activeCapability, setActiveCapability] = useState<number | null>(null);
  const [activeBottomCard, setActiveBottomCard] = useState<'corridor' | 'research' | null>(null);

  return (
    <div className="w-full flex flex-col gap-12 md:gap-16 mt-2">
      {/* Section 1: Why arrival times suddenly jump mid-journey */}
      <section aria-labelledby="why-delays-jump-heading" className="pt-8 border-t border-slate-200/80">
        <div className="max-w-2xl">
          <h2
            id="why-delays-jump-heading"
            className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight leading-snug"
          >
            Why arrival times suddenly jump mid-journey
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            Simple arrival estimates add current lateness directly to the printed timetable. On
            shared corridors, congestion and train-priority interactions cause delays to grow in
            steps rather than smoothly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 mt-6">
          {/* Box 1: Loop-line priority holds (Pastel Powder Blue) */}
          <InteractiveCard
            glowColor="rgba(147, 197, 253, 0.28)"
            isSelected={activeCause === 'loop'}
            onSelect={() => setActiveCause((prev) => (prev === 'loop' ? null : 'loop'))}
            className={`min-w-0 rounded-2xl bg-[#F6FAFF]/95 backdrop-blur-xs border border-[#DCE8F8] border-l-4 border-l-[#93C5FD] p-5 sm:p-6 shadow-xs hover:shadow-md ${
              activeCause === 'loop' ? 'ring-2 ring-[#A6CCF5]' : ''
            } ${activeCause === 'freight' ? 'opacity-75' : 'opacity-100'}`}
          >
            <h3 className="text-base font-bold text-slate-800 leading-snug">
              Losing your priority slot at loop lines
            </h3>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-600 leading-relaxed">
              <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7FB3EB] mt-2 shrink-0" />
                <span>
                  Once a passenger train slips off its scheduled path, section controllers may side-line
                  it onto a station loop line.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7FB3EB] mt-2 shrink-0" />
                <span>
                  Higher-priority services—such as Vande Bharat or Rajdhani—are cleared to overtake
                  first on the main line.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7FB3EB] mt-2 shrink-0" />
                <span>
                  Holding for passage and starter signal clearance adds sudden delay minutes even if
                  the train had been running well.
                </span>
              </li>
            </ul>
          </InteractiveCard>

          {/* Box 2: Unlisted goods trains ahead (Pastel Blush Rose) */}
          <InteractiveCard
            glowColor="rgba(244, 180, 212, 0.28)"
            isSelected={activeCause === 'freight'}
            onSelect={() => setActiveCause((prev) => (prev === 'freight' ? null : 'freight'))}
            className={`min-w-0 rounded-2xl bg-[#FFF7FA]/95 backdrop-blur-xs border border-[#F6DCE8] border-l-4 border-l-[#F2B5D4] p-5 sm:p-6 shadow-xs hover:shadow-md ${
              activeCause === 'freight' ? 'ring-2 ring-[#F2B5D4]' : ''
            } ${activeCause === 'loop' ? 'opacity-75' : 'opacity-100'}`}
          >
            <h3 className="text-base font-bold text-slate-800 leading-snug">
              Unlisted goods trains ahead
            </h3>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-600 leading-relaxed">
              <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E598BF] mt-2 shrink-0" />
                <span>
                  Heavy freight traffic shares the same trunk tracks without appearing in passenger
                  timetables.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E598BF] mt-2 shrink-0" />
                <span>
                  RAIL-PULSE applies a Phantom Freight heuristic near freight junctions such as
                  Jakhapura, Nergundi, and Barang by watching slowdowns in preceding passenger
                  trains.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E598BF] mt-2 shrink-0" />
                <span>
                  Uses a 1.5&times; Sectional Traversal Ratio threshold as a probabilistic
                  congestion inference—not confirmed freight tracking.
                </span>
              </li>
            </ul>
          </InteractiveCard>
        </div>
      </section>

      {/* Section 2: Built around real timetable quirks, not ideal conditions */}
      <section aria-labelledby="forecast-engine-heading">
        <InteractiveCard
          lift={false}
          glowColor="rgba(196, 181, 253, 0.2)"
          className="bg-white/95 backdrop-blur-xs border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-xs hover:shadow-md"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-start">
            {/* Left: Forecasting approach + Interactive P10/P50/P90 Selector */}
            <div className="md:col-span-5 min-w-0 flex flex-col gap-4">
              <div>
                <h2
                  id="forecast-engine-heading"
                  className="text-lg sm:text-xl font-bold text-slate-800 tracking-tight leading-snug"
                >
                  Built around real timetable quirks, not ideal conditions
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mt-2">
                  Instead of one fixed guess, RAIL-PULSE models key corridor signals together:
                </p>
              </div>

              <ul className="space-y-1 text-sm text-slate-600">
                {CORRIDOR_SIGNALS.map((signal) => {
                  const isHighlighted = activeBand === signal.linkedBand;
                  return (
                    <li
                      key={signal.label}
                      onMouseEnter={() => setActiveBand(signal.linkedBand)}
                      onClick={() => setActiveBand(signal.linkedBand)}
                      className={`flex items-center gap-2 rounded-lg px-2 py-1 -mx-2 cursor-pointer transition-colors ${
                        isHighlighted
                          ? 'bg-[#F3F0FF]/90 text-slate-800 font-medium'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 transition-transform duration-200 ${
                          isHighlighted ? 'bg-[#8B7AE8] scale-125' : 'bg-[#A5B4FC]'
                        }`}
                      />
                      <span>{signal.label}</span>
                    </li>
                  );
                })}
              </ul>

              <div className="rounded-xl bg-[#F8F7FF] border border-[#E5E0FA] p-3.5 space-y-2.5">
                <div className="space-y-1.5" role="radiogroup" aria-label="Prediction arrival bands">
                  {PREDICTION_BANDS.map((band) => {
                    const selected = activeBand === band.code;
                    return (
                      <button
                        key={band.code}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setActiveBand(band.code)}
                        onMouseEnter={() => setActiveBand(band.code)}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg border text-left text-sm cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4B5FD] ${
                          selected
                            ? `${band.activeRowClass} shadow-2xs`
                            : 'border-transparent hover:bg-white/80'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md border shrink-0 ${band.badgeClass}`}
                          >
                            {band.code}
                          </span>
                          <span className="text-slate-700 font-medium truncate">{band.label}</span>
                        </div>
                        {selected && (
                          <motion.span
                            layoutId="activeBandIndicator"
                            className={`w-2 h-2 rounded-full shrink-0 ${band.dotColor}`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-[#E5E0FA]">
                  Probabilistic forecast windows under changing corridor conditions—not guaranteed
                  timings.
                </p>
              </div>
            </div>

            {/* Right: Interactive operational capabilities */}
            <div className="md:col-span-7 min-w-0 divide-y divide-slate-200/80 border-t md:border-t-0 md:border-l border-slate-200/80 pt-6 md:pt-0 md:pl-8">
              {OPERATIONAL_CAPABILITIES.map((item, idx) => {
                const isSelected = activeCapability === idx;
                return (
                  <div
                    key={item.title}
                    onClick={() => setActiveCapability((prev) => (prev === idx ? null : idx))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveCapability((prev) => (prev === idx ? null : idx));
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    className={`relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4B5FD] rounded-xl transition-colors ${
                      idx === 0
                        ? 'pb-4'
                        : idx === OPERATIONAL_CAPABILITIES.length - 1
                          ? 'pt-4'
                          : 'py-4'
                    }`}
                  >
                    <div
                      className={`rounded-xl px-3 py-2 -mx-3 transition-colors duration-200 ${
                        isSelected ? 'bg-[#F8F7FF]' : 'hover:bg-[#FAF9FF]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`font-mono text-xs font-bold px-1.5 py-0.5 rounded-md shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#E5DEFF] text-[#4C3D7A]'
                              : 'bg-[#F1EEFF] text-[#67579E]'
                          }`}
                        >
                          {item.index}
                        </span>
                        <h3 className="text-sm sm:text-[15px] font-bold text-slate-800 leading-snug">
                          {item.title}
                        </h3>
                      </div>
                      <ul className="mt-2 ml-8 space-y-1.5 text-sm text-slate-600 leading-relaxed">
                        {item.bullets.map((point) => (
                          <li key={point} className="flex items-start gap-2">
                            <span
                              className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 transition-colors ${
                                isSelected ? 'bg-[#9F8DF4]' : 'bg-[#C4B5FD]'
                              }`}
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </InteractiveCard>
      </section>

      {/* Section 3: Research, corridor coverage, and future scope */}
      <section aria-labelledby="corridor-coverage-heading" className="pt-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {/* Left Box: Built for Indian railway corridors (Pastel Periwinkle) */}
          <InteractiveCard
            glowColor="rgba(165, 180, 252, 0.28)"
            isSelected={activeBottomCard === 'corridor'}
            onSelect={() =>
              setActiveBottomCard((prev) => (prev === 'corridor' ? null : 'corridor'))
            }
            className={`min-w-0 rounded-2xl bg-[#F6F8FF]/95 backdrop-blur-xs border border-[#DFE5FA] p-5 sm:p-6 shadow-xs hover:shadow-md flex flex-col gap-3 ${
              activeBottomCard === 'corridor' ? 'ring-2 ring-[#B8C4F8]' : ''
            }`}
          >
            <div className="flex flex-col gap-3">
              <h2
                id="corridor-coverage-heading"
                className="text-lg font-bold text-slate-800 tracking-tight leading-snug"
              >
                Built for Indian railway corridors
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-600 leading-relaxed">
                <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#95A6F0] mt-2 shrink-0" />
                  <span>
                    <strong className="font-semibold text-slate-800">Modeled corridors:</strong>{' '}
                    206 km Bhadrak–Puri East Coast Railway route (via Cuttack, Bhubaneswar, Khurda
                    Road) and 115 km Howrah–Kharagpur South Eastern Railway route (via Santragachi,
                    Mecheda) with interactive demo scenarios.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#95A6F0] mt-2 shrink-0" />
                  <span>
                    <strong className="font-semibold text-slate-800">Architecture:</strong> FastAPI,
                    PostGIS, Redis, LightGBM quantile models, and MapLibre GL.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#95A6F0] mt-2 shrink-0" />
                  <span>
                    <strong className="font-semibold text-slate-800">Expandable design:</strong>{' '}
                    Built to scale to new railway routes by loading additional station topology,
                    timetable slack, and block speeds.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C4B5FD] mt-2 shrink-0" />
                  <span>
                    <strong className="font-semibold text-slate-800">Future possibilities:</strong>{' '}
                    Official freight integrations, Kavach signalling telemetry, and live operational
                    alerts in Odia and Hindi.
                  </span>
                </li>
              </ul>
            </div>
          </InteractiveCard>

          {/* Right Box: Research and data foundation (Pastel Blush) */}
          <InteractiveCard
            glowColor="rgba(244, 180, 212, 0.28)"
            isSelected={activeBottomCard === 'research'}
            onSelect={() =>
              setActiveBottomCard((prev) => (prev === 'research' ? null : 'research'))
            }
            className={`min-w-0 rounded-2xl bg-[#FDF7FA]/95 backdrop-blur-xs border border-[#F2DFEA] p-5 sm:p-6 shadow-xs hover:shadow-md flex flex-col justify-between gap-5 ${
              activeBottomCard === 'research' ? 'ring-2 ring-[#F2B8D4]' : ''
            }`}
          >
            <div className="flex flex-col justify-between gap-5 h-full">
              <div className="space-y-3">
                <h2
                  id="research-foundation-heading"
                  className="text-lg font-bold text-slate-800 tracking-tight leading-snug"
                >
                  Research and data foundation
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Delay-propagation and timetable-slack concepts draw on railway operations sources:
                </p>
                <ul className="space-y-1.5 text-sm text-slate-600 leading-relaxed">
                  <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E5A3C6] mt-2 shrink-0" />
                    <span>Railway delay-propagation research, including IIT Kharagpur studies</span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E5A3C6] mt-2 shrink-0" />
                    <span>CRIS railway information systems &amp; ULIP documentation</span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-lg px-2 py-1 -mx-2 transition-colors hover:bg-white/75">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E5A3C6] mt-2 shrink-0" />
                    <span>East Coast Railway timetables and sectional recovery buffers</span>
                  </li>
                </ul>
              </div>

              <div className="pt-3 border-t border-[#EFE0E9] flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Built by Team Wicked Heckers</span>
              </div>
            </div>
          </InteractiveCard>
        </div>
      </section>
    </div>
  );
};
