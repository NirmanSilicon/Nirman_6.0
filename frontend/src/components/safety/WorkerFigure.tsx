import React from 'react';

interface WorkerFigureProps {
  hasHelmet: boolean;
  hasVest: boolean;
  inZone: boolean;
  size?: "sm" | "md" | "lg";
  posture?: "standing" | "fallen";
}

export const WorkerFigure: React.FC<WorkerFigureProps> = ({
  hasHelmet,
  hasVest,
  inZone,
  size = "md",
  posture = "standing"
}) => {
  const isDanger = inZone || !hasHelmet || !hasVest || posture === "fallen";
  const isFallen = posture === "fallen";

  return (
    <div className={`relative w-full h-full flex flex-col items-center justify-end overflow-hidden pointer-events-none select-none transition-transform duration-500 ${
      isFallen ? "rotate-90 scale-90 translate-y-3" : ""
    }`}>
      <svg 
        viewBox="0 0 100 160" 
        className="w-full h-full max-h-[140px] drop-shadow-md"
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Glow if in danger */}
        {isDanger && (
          <ellipse cx="50" cy="80" rx="36" ry="65" fill={isFallen ? "rgba(239, 68, 68, 0.35)" : "rgba(251, 122, 130, 0.2)"} />
        )}

        {/* --- HEAD & HELMET --- */}
        {hasHelmet ? (
          /* HARD HAT (Safety Helmet) */
          <g>
            {/* Hard hat dome */}
            <path d="M 36 28 C 36 17, 64 17, 64 28 Z" fill="#FBBF24" stroke="#D97706" strokeWidth="1.5" />
            {/* Hard hat brim */}
            <ellipse cx="50" cy="28" rx="18" ry="3.5" fill="#F59E0B" />
            {/* Face */}
            <ellipse cx="50" cy="35" rx="10" ry="11" fill="#FBBF24" opacity="0.85" />
            {/* Safety Goggles */}
            <rect x="42" y="32" width="16" height="5" rx="2" fill="#38BDF8" opacity="0.8" />
          </g>
        ) : (
          /* BARE HEAD (MISSING HELMET VIOLATION) */
          <g>
            {/* Red pulsing warning ring over head */}
            <circle cx="50" cy="24" r="16" stroke="#FB7A82" strokeWidth="1.5" strokeDasharray="3 2">
              <animate attributeName="r" values="14;18;14" dur="1.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0.4;1" dur="1.2s" repeatCount="indefinite" />
            </circle>
            {/* Exposed Hair */}
            <path d="M 38 24 C 38 14, 62 14, 62 24 C 62 21, 38 21, 38 24 Z" fill="#475569" />
            {/* Bare Face / Head */}
            <ellipse cx="50" cy="27" rx="11" ry="12" fill="#F87171" opacity="0.85" />
            {/* Eyes */}
            <circle cx="46" cy="26" r="1.5" fill="#1E293B" />
            <circle cx="54" cy="26" r="1.5" fill="#1E293B" />
            {/* Mouth */}
            <path d="M 47 33 Q 50 35 53 33" stroke="#1E293B" strokeWidth="1" fill="none" />
            {/* Warning tag */}
            <text x="50" y="11" textAnchor="middle" fill="#FB7A82" fontSize="7" fontWeight="bold" fontFamily="monospace">
              NO HELMET!
            </text>
          </g>
        )}

        {/* Neck */}
        <rect x="46" y="38" width="8" height="6" fill="#F87171" opacity="0.7" />

        {/* --- TORSO & HIGH-VIS VEST --- */}
        {hasVest ? (
          <g>
            {/* Base Under-shirt */}
            <path d="M 30 46 L 70 46 L 68 92 L 32 92 Z" fill="#1E293B" />
            {/* High-Vis Safety Vest (Fluorescent Yellow-Green / Neon Orange) */}
            <path d="M 32 46 L 45 46 L 47 90 L 32 90 Z" fill="#84CC16" />
            <path d="M 55 46 L 68 46 L 68 90 L 53 90 Z" fill="#84CC16" />
            <path d="M 43 70 L 57 70 L 57 88 L 43 88 Z" fill="#84CC16" />
            {/* 3M Silver Reflective Stripes */}
            <rect x="33" y="60" width="34" height="4" fill="#E2E8F0" opacity="0.9" />
            <rect x="33" y="76" width="34" height="4" fill="#E2E8F0" opacity="0.9" />
            <line x1="38" y1="46" x2="38" y2="90" stroke="#CBD5E1" strokeWidth="2.5" />
            <line x1="62" y1="46" x2="62" y2="90" stroke="#CBD5E1" strokeWidth="2.5" />
          </g>
        ) : (
          /* PLAIN T-SHIRT (NO VEST VIOLATION) */
          <g>
            <path d="M 30 46 L 70 46 L 68 92 L 32 92 Z" fill="#64748B" />
            <text x="50" y="68" textAnchor="middle" fill="#FB7A82" fontSize="6" fontWeight="bold" fontFamily="monospace">
              NO VEST
            </text>
          </g>
        )}

        {/* Arms */}
        <rect x="23" y="48" width="8" height="34" rx="3" fill="#1E293B" transform="rotate(8 23 48)" />
        <circle cx="21" cy="85" r="4" fill="#F87171" opacity="0.8" /> {/* Hand */}
        
        <rect x="69" y="48" width="8" height="34" rx="3" fill="#1E293B" transform="rotate(-8 69 48)" />
        <circle cx="79" cy="85" r="4" fill="#F87171" opacity="0.8" /> {/* Hand */}

        {/* Heavy Duty Tool Belt */}
        <rect x="30" y="90" width="40" height="6" rx="1.5" fill="#334155" />
        <rect x="47" y="89" width="6" height="8" rx="1" fill="#F59E0B" />

        {/* --- LEGS & WORK TROUSERS --- */}
        <path d="M 33 96 L 48 96 L 46 142 L 34 142 Z" fill="#0F172A" />
        <path d="M 52 96 L 67 96 L 66 142 L 54 142 Z" fill="#0F172A" />
        {/* Knee Reinforcements */}
        <rect x="35" y="114" width="10" height="12" rx="2" fill="#1E293B" />
        <rect x="55" y="114" width="10" height="12" rx="2" fill="#1E293B" />

        {/* --- STEEL-TOE SAFETY BOOTS --- */}
        <path d="M 32 142 L 48 142 L 48 152 L 28 152 Z" fill="#78350F" />
        <path d="M 52 142 L 68 142 L 72 152 L 52 152 Z" fill="#78350F" />
      </svg>
    </div>
  );
};
