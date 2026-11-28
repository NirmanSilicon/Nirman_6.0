import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Search, Activity, ShieldCheck } from 'lucide-react';
import { useRailStore } from '../../stores/useRailStore';
import { TRANSLATIONS } from './translations';
import { InteractiveCard } from './InteractiveCard';

export const HowItWorks: React.FC = () => {
  const { language } = useRailStore();
  const t = TRANSLATIONS[language].steps;
  const [activeStep, setActiveStep] = useState<number | null>(null);

  const steps = [
    {
      badge: t.s1Badge,
      title: t.s1Title,
      desc: t.s1Desc,
      icon: Search,
      cardStyle: 'bg-[#F5F9FF]/95 border-[#D8E7FA] border-t-4 border-t-[#A6CCF5]',
      selectedStyle: 'ring-2 ring-[#A6CCF5] shadow-md',
      badgeColor: 'text-[#4A719C]',
      iconBg: 'bg-[#E2EFFD] text-[#3E6896]',
      glowColor: 'rgba(147, 197, 253, 0.28)',
      dotColor: 'bg-[#7FB3EB]',
    },
    {
      badge: t.s2Badge,
      title: t.s2Title,
      desc: t.s2Desc,
      icon: Activity,
      cardStyle: 'bg-[#F7F5FF]/95 border-[#E3DCFA] border-t-4 border-t-[#C8B9FA]',
      selectedStyle: 'ring-2 ring-[#C8B9FA] shadow-md',
      badgeColor: 'text-[#67579E]',
      iconBg: 'bg-[#ECE7FE] text-[#5B4B8A]',
      glowColor: 'rgba(196, 181, 253, 0.28)',
      dotColor: 'bg-[#A793F4]',
    },
    {
      badge: t.s3Badge,
      title: t.s3Title,
      desc: t.s3Desc,
      icon: ShieldCheck,
      cardStyle: 'bg-[#FFF6FA]/95 border-[#F8DCEB] border-t-4 border-t-[#F2B8D4]',
      selectedStyle: 'ring-2 ring-[#F2B8D4] shadow-md',
      badgeColor: 'text-[#965373]',
      iconBg: 'bg-[#FCE7F1] text-[#844564]',
      glowColor: 'rgba(244, 180, 212, 0.28)',
      dotColor: 'bg-[#E598BF]',
    },
  ];

  return (
    <section aria-label="How Rail-Pulse works" className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {steps.map((step, i) => {
          const Icon = step.icon;
          const isSelected = activeStep === i;
          return (
            <InteractiveCard
              key={i}
              glowColor={step.glowColor}
              isSelected={isSelected}
              onSelect={() => setActiveStep((prev) => (prev === i ? null : i))}
              className={`group rounded-2xl backdrop-blur-xs border ${step.cardStyle} p-5 sm:p-6 shadow-xs hover:shadow-md flex flex-col ${
                isSelected ? step.selectedStyle : ''
              }`}
            >
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold tracking-wider uppercase ${step.badgeColor}`}>
                      {step.badge}
                    </span>
                    {isSelected && (
                      <motion.span
                        layoutId="howItWorksActiveDot"
                        className={`w-1.5 h-1.5 rounded-full ${step.dotColor}`}
                      />
                    )}
                  </div>
                  <motion.div
                    animate={isSelected ? { scale: 1.08, rotate: 4 } : { scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    className={`w-8 h-8 rounded-xl ${step.iconBg} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
                  >
                    <Icon className="w-4 h-4" />
                  </motion.div>
                </div>
                <h4 className="text-base font-bold text-slate-800 leading-snug">
                  {step.title}
                </h4>
                <p className="text-sm leading-relaxed text-slate-600 mt-1.5">
                  {step.desc}
                </p>
              </div>
            </InteractiveCard>
          );
        })}
      </div>
    </section>
  );
};
