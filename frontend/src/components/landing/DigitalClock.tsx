import React, { useEffect, useState } from 'react';

const SEGMENT_PATHS = [
  'M5 2 H19 L17 5.2 H7 Z', // a (top)
  'M20.8 3.5 L21.6 4.5 V18.2 L20.5 19.4 L18.2 17.4 V6.1 Z', // b (top-right)
  'M20.5 20.6 L21.6 21.8 V35.5 L20.8 36.5 L18.2 33.9 V22.6 Z', // c (bottom-right)
  'M7 34.8 H17 L19 38 H5 Z', // d (bottom)
  'M3.5 20.6 L5.8 22.6 V33.9 L3.2 36.5 L2.4 35.5 V21.8 Z', // e (bottom-left)
  'M3.2 3.5 L5.8 6.1 V17.4 L3.5 19.4 L2.4 18.2 V4.5 Z', // f (top-left)
  'M5.5 20 L7.2 18.3 H16.8 L18.5 20 L16.8 21.7 H7.2 Z', // g (middle)
] as const;

const DIGIT_SEGMENTS: Record<string, readonly number[]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
};

function getISTTime24(date: Date): { hh: string; mm: string; ss: string; colonOn: boolean } {
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(date);

  const [hh = '00', mm = '00', ss = '00'] = formatted.split(':');
  const secNum = Number.parseInt(ss, 10);
  return { hh, mm, ss, colonOn: Number.isNaN(secNum) ? true : secNum % 2 === 0 };
}

const LIT_SEGMENT_COLOR = '#0F294A';
const UNLIT_SEGMENT_COLOR = 'rgba(15, 41, 74, 0.08)';

const SevenSegmentDigit: React.FC<{ value: string; size?: 'md' | 'sm' }> = ({
  value,
  size = 'md',
}) => {
  const mask = DIGIT_SEGMENTS[value] ?? DIGIT_SEGMENTS['0'];
  const sizeClass = size === 'sm' ? 'w-3.5 h-6' : 'w-4 sm:w-[18px] h-7 sm:h-8';

  return (
    <svg
      viewBox="0 0 24 40"
      aria-hidden="true"
      className={`${sizeClass} -skew-x-6 overflow-visible shrink-0`}
    >
      {SEGMENT_PATHS.map((d, idx) => {
        const lit = mask[idx] === 1;
        return (
          <path
            key={idx}
            d={d}
            fill={lit ? LIT_SEGMENT_COLOR : UNLIT_SEGMENT_COLOR}
          />
        );
      })}
    </svg>
  );
};

const SegmentColon: React.FC<{ lit: boolean }> = ({ lit }) => (
  <svg
    viewBox="0 0 8 40"
    aria-hidden="true"
    className="w-2 h-7 sm:h-8 -skew-x-6 shrink-0"
  >
    <circle
      cx="4.2"
      cy="13.5"
      r="1.9"
      fill={lit ? LIT_SEGMENT_COLOR : 'rgba(15, 41, 74, 0.16)'}
    />
    <circle
      cx="3.8"
      cy="26.5"
      r="1.9"
      fill={lit ? LIT_SEGMENT_COLOR : 'rgba(15, 41, 74, 0.16)'}
    />
  </svg>
);

export const DigitalClock: React.FC = () => {
  const [time, setTime] = useState(() => getISTTime24(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = getISTTime24(new Date());
      setTime((prev) =>
        prev.hh === next.hh && prev.mm === next.mm && prev.ss === next.ss ? prev : next
      );
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  const { hh, mm, ss, colonOn } = time;

  return (
    <div
      role="timer"
      aria-label={`Current IST 24-hour time: ${hh}:${mm}:${ss}`}
      title="Indian Standard Time (24-Hour Clock)"
      className="relative inline-flex items-center gap-2.5 px-3 sm:px-3.5 py-2 rounded-2xl bg-gradient-to-b from-[#EBF5FF]/95 via-[#DCEEFF]/95 to-[#CFE5FC]/95 backdrop-blur-md border border-[#B3D5F8] ring-1 ring-white/75 shadow-[0_8px_20px_-10px_rgba(15,41,74,0.22)] select-none"
    >
      {/* Recessed Pastel-Blue Digital LCD Screen */}
      <div className="relative flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#E3F1FE] border border-[#B7D7F6] shadow-[inset_0_2px_5px_rgba(15,41,74,0.12)] overflow-hidden">
        {/* Subtle glass reflection */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/55 to-transparent" />

        <div className="relative flex items-center gap-1">
          <SevenSegmentDigit value={hh[0]} />
          <SevenSegmentDigit value={hh[1]} />
          <SegmentColon lit={colonOn} />
          <SevenSegmentDigit value={mm[0]} />
          <SevenSegmentDigit value={mm[1]} />
        </div>

        <div className="relative flex items-end gap-0.5 pl-1 pb-0.5 border-l border-[#0F294A]/15 ml-0.5">
          <SevenSegmentDigit value={ss[0]} size="sm" />
          <SevenSegmentDigit value={ss[1]} size="sm" />
        </div>
      </div>

      {/* Micro 24H / IST Bezel Label */}
      <div className="flex flex-col items-start justify-center leading-none gap-1 pr-0.5">
        <span className="text-[9px] font-mono font-extrabold tracking-widest text-[#0F294A]">
          24H
        </span>
        <span className="text-[9px] font-mono font-bold tracking-wider text-sky-800/75">
          IST
        </span>
      </div>
    </div>
  );
};
