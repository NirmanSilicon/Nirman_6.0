import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  EDUCATION_HUB_CONTENT,
  type FraudPatternKey,
} from '../i18n/educationHubData.ts';
import type { ChannelType, Language } from '../types/fraud.ts';
import { LanguageBar } from './LanguageBar.tsx';

interface EducationHubSectionProps {
  language: Language;
  languageLabel: string;
  onChangeLanguage: (lang: Language) => void;
  onJumpToChecker: (channel?: ChannelType) => void;
}

export function EducationHubSection({
  language,
  languageLabel,
  onChangeLanguage,
  onJumpToChecker,
}: EducationHubSectionProps) {
  const content = EDUCATION_HUB_CONTENT[language];
  const [activePatternId, setActivePatternId] = useState<FraudPatternKey>('kyc-sms');
  const [answers, setAnswers] = useState<Partial<Record<FraudPatternKey, 'fraud' | 'safe'>>>({});

  const activeIndex = Math.max(
    0,
    content.patterns.findIndex((p) => p.id === activePatternId)
  );
  const activePattern = content.patterns[activeIndex] ?? content.patterns[0];
  const userAnswer = answers[activePattern.id];
  const isAnswered = userAnswer !== undefined;
  const isCorrect = isAnswered && userAnswer === activePattern.quickCheck.correctAnswer;
  const completedCount = Object.keys(answers).length;

  function handleStep(delta: number) {
    const nextIndex =
      (activeIndex + delta + content.patterns.length) % content.patterns.length;
    setActivePatternId(content.patterns[nextIndex].id);
  }

  return (
    <section
      id="education-hub"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 scroll-mt-20"
    >
      {/* Section Header + Language Switcher */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2547] text-balance mb-2">
            {content.sectionTitle}
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            {content.sectionSubtitle}
          </p>
        </div>

        <LanguageBar
          language={language}
          onChangeLanguage={onChangeLanguage}
          label={languageLabel}
        />
      </div>

      {/* Interactive Fraud Pattern Category Selector */}
      <div
        role="tablist"
        aria-label={content.sectionTitle}
        className="mb-6 flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EEF3FA] border border-[#D8E2F0] rounded-xl"
      >
        {content.patterns.map((pattern) => {
          const isSelected = pattern.id === activePattern.id;
          const isDone = answers[pattern.id] !== undefined;
          return (
            <button
              key={pattern.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActivePatternId(pattern.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] ${
                isSelected
                  ? 'bg-[#0F2547] text-white shadow-xs'
                  : 'text-[#0F2547]/80 hover:text-[#0F2547] hover:bg-white/80'
              }`}
            >
              <span className="font-mono text-[11px] opacity-75 tabular-nums">
                {pattern.number}
              </span>
              <span>{pattern.tabLabel}</span>
              {isDone && (
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected ? 'text-[#86EFAC]' : 'text-[#15803D]'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Dynamic Two-Column Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Active Fraud Pattern Guide */}
        <article
          role="tabpanel"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between"
        >
          <div>
            {/* Editorial index + unboxed metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <span className="font-mono font-semibold text-[#1E40AF] tabular-nums">
                  {activePattern.number}
                </span>
                <span>{activePattern.channelMeta}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#991B1B] font-semibold">
                  {activePattern.riskMeta}
                </span>
              </div>

              <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                0{activeIndex + 1} / 0{content.patterns.length}
              </span>
            </div>

            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F2547] text-balance mt-4 mb-2.5">
              {activePattern.title}
            </h3>
            <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed mb-5">
              {activePattern.overview}
            </p>

            {/* Realistic Scam Lure Example */}
            <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 mb-5">
              <p className="text-xs font-semibold text-[#991B1B] mb-1.5">
                {activePattern.exampleLabel}
              </p>
              <p className="text-sm text-[#7F1D1D] leading-relaxed font-medium">
                {activePattern.scamExample}
              </p>
            </div>

            {/* Warning Signs to Spot */}
            <div className="mb-5">
              <h4 className="text-xs font-semibold text-[#0F2547] mb-3">
                {content.redFlagsHeading}
              </h4>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {activePattern.redFlags.map((flag, idx) => (
                  <li key={`${activePattern.id}-flag-${idx}`} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="font-mono text-xs font-semibold text-[#B91C1C] tabular-nums pt-0.5 shrink-0">
                      0{idx + 1}.
                    </span>
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Safe Action */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-semibold text-[#166534] mb-1.5">
                {content.safeActionHeading}
              </h4>
              <p className="text-sm text-slate-800 leading-relaxed font-medium">
                {activePattern.safeAction}
              </p>
            </div>
          </div>

          {/* Card Footer: Jump to Checker + Prev/Next Tip Controls */}
          <div className="mt-6 pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onJumpToChecker(activePattern.targetChannel)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E40AF] hover:text-[#0F2547] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] rounded"
            >
              <span>{activePattern.tryCheckerLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0F2547] bg-[#F8FAFC] border border-slate-200 rounded-lg hover:bg-[#EEF3FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{content.prevTip}</span>
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0F2547] bg-[#F8FAFC] border border-slate-200 rounded-lg hover:bg-[#EEF3FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
              >
                <span>{content.nextTip}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </article>

        {/* Right Column: Interactive Quick Check + Everyday Golden Rules */}
        <aside className="lg:col-span-5 bg-[#F3F7FD] border border-[#D7E3F4] rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="inline-flex items-center gap-2 text-[#0F2547]">
                <BookOpen className="w-4 h-4 text-[#1E40AF] shrink-0" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold">
                  {content.quickCheckTitle}
                </h3>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                {content.progressLabel}: {completedCount}/{content.patterns.length}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
              {content.quickCheckSubtitle}
            </p>

            {/* Scenario Prompt */}
            <div className="rounded-xl bg-white border border-[#D7E3F4] p-4 mb-4">
              <p className="text-sm text-[#0F2547] leading-relaxed font-medium">
                {activePattern.quickCheck.prompt}
              </p>
            </div>

            {/* Interactive Answer Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setAnswers((prev) => ({ ...prev, [activePattern.id]: 'fraud' }))
                }
                aria-pressed={userAnswer === 'fraud'}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] ${
                  userAnswer === 'fraud'
                    ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                    : 'bg-white border-slate-200 text-[#991B1B] hover:bg-[#FEF2F2] hover:border-[#FECACA]'
                }`}
              >
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{content.btnLikelyFraud}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setAnswers((prev) => ({ ...prev, [activePattern.id]: 'safe' }))
                }
                aria-pressed={userAnswer === 'safe'}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] ${
                  userAnswer === 'safe'
                    ? 'bg-[#15803D] border-[#15803D] text-white'
                    : 'bg-white border-slate-200 text-[#166534] hover:bg-[#ECFDF5] hover:border-[#BBF7D0]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{content.btnSafe}</span>
              </button>
            </div>

            {/* Instant Feedback Panel */}
            {isAnswered && (
              <div
                aria-live="polite"
                className={`mt-4 rounded-xl border p-4 text-sm leading-relaxed ${
                  isCorrect
                    ? 'bg-[#ECFDF5] border-[#86EFAC] text-[#14532D]'
                    : 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]'
                }`}
              >
                <p className="font-semibold mb-1">
                  {isCorrect ? content.correctLabel : content.reviewLabel}
                </p>
                <p>{activePattern.quickCheck.explanation}</p>
              </div>
            )}
          </div>

          {/* Everyday Golden Rules */}
          <div className="pt-5 border-t border-[#D7E3F4]">
            <h4 className="text-xs font-semibold text-[#0F2547] mb-3">
              {content.goldenRulesTitle}
            </h4>
            <ol className="space-y-2.5 text-sm text-slate-700">
              {content.goldenRules.map((rule, idx) => (
                <li key={`rule-${idx}`} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-xs font-semibold text-[#0F2547] tabular-nums pt-0.5 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
}
