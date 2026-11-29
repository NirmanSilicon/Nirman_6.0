/** Orbit mark: the loop (ring), a chip at the centre and the "spark" of recovered value riding the ring. */
export function LogoMark({ size = 32, spin = false }: { size?: number; spin?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={'logo-mark' + (spin ? ' spin' : '')}>
      <circle cx="32" cy="32" r="23" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="2" />
      <g className="logo-orbit">
        <path d="M32 9a23 23 0 1 1-21.6 15.2" fill="none" stroke="#F2F2F3" strokeWidth="5.5" strokeLinecap="round" />
        <circle cx="10.4" cy="24.2" r="4.6" fill="#F2F2F3" />
      </g>
      <rect x="23" y="23" width="18" height="18" rx="4.5" fill="#F2F2F3" />
      <path d="M28 23v-3M36 23v-3M28 44v-3M36 44v-3M23 28h-3M23 36h-3M44 28h-3M44 36h-3" stroke="#F2F2F3" strokeWidth="2" strokeLinecap="round" />
      <rect x="28" y="28" width="8" height="8" rx="2" fill="#0B0B0C" />
    </svg>
  )
}

export default function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="logo" aria-label="OuroBoros">
      <LogoMark size={size} />
      <span className="logo-text">Ouro<b>Boros</b></span>
    </span>
  )
}
