import type { ReactNode, SVGProps } from 'react'

export type IconProps = SVGProps<SVGSVGElement> & { size?: number }
const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 }
const I = (children: ReactNode) => {
  const Icon = ({ size = 20, ...props }: IconProps) => <svg {...base} width={size} height={size} strokeLinecap="round" strokeLinejoin="round" {...props}>{children}</svg>
  return Icon
}

export const Camera = I(<><path d="M4 8h3l1.6-2.2h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13.5" r="3.6" /></>)
export const Upload = I(<><path d="M12 16V4M7 9l5-5 5 5" /><path d="M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" /></>)
export const Back = I(<path d="M15 5l-7 7 7 7" />)
export const Close = I(<path d="M6 6l12 12M18 6L6 18" />)
export const Check = I(<path d="M5 12.5l4.5 4.5L19 7.5" />)
export const Flash = I(<path d="M13 3L5 14h6l-1 7 8-11h-6l1-7Z" />)
export const Chip = I(<><rect x="6" y="6" width="12" height="12" rx="2" /><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" /></>)
export const Rupee = I(<><path d="M7 5h10M7 9h10M7 5c5 0 7 1.5 7 4s-2 4-7 4l6 6" /></>)
export const Route = I(<><circle cx="6" cy="18" r="2.2" /><circle cx="18" cy="6" r="2.2" /><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8" /></>)
export const Leaf = I(<><path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14" /><path d="M5 19c2-4 5-7 9-9" /></>)
export const Shield = I(<><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" /><path d="M9 12l2.2 2.2L15.5 10" /></>)
export const Pin = I(<><path d="M12 21s-7-6.2-7-11.2A7 7 0 0 1 19 9.8C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.8" r="2.4" /></>)
export const Download = I(<><path d="M12 4v12M7 11l5 5 5-5" /><path d="M5 20h14" /></>)
export const Edit = I(<><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3Z" /><path d="M14 7l3 3" /></>)
export const Warn = I(<><path d="M12 4l9 16H3L12 4Z" /><path d="M12 10v4M12 17.2v.1" /></>)
export const Arrow = I(<path d="M5 12h14M13 6l6 6-6 6" />)
export const Sparkle = I(<><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /></>)
export const Share = I(<><circle cx="6" cy="12" r="2.2" /><circle cx="18" cy="6" r="2.2" /><circle cx="18" cy="18" r="2.2" /><path d="M8 11l8-4M8 13l8 4" /></>)
export const MapIcon = I(<><path d="M9 4L3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4Z" /><path d="M9 4v13M15 7v13" /></>)
export const User = I(<><circle cx="12" cy="8.5" r="3.6" /><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4" /></>)
export const Globe = I(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9S14.6 18.4 12 21c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3Z" /></>)
export const Trophy = I(<><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" /></>)
export const External = I(<><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>)
export const Refresh = I(<><path d="M20 11a8 8 0 0 0-14-4M4 4v4h4" /><path d="M4 13a8 8 0 0 0 14 4M20 20v-4h-4" /></>)
export const Logout = I(<><path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9" /></>)
export const Phone = I(<path d="M6 4h3l1.5 4-2 1.3a10 10 0 0 0 5.2 5.2L15 12.5l4 1.5v3a2 2 0 0 1-2 2A13 13 0 0 1 4 6a2 2 0 0 1 2-2Z" />)
export const Menu = I(<path d="M4 7h16M4 12h16M4 17h16" />)
export const Home = I(<><path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8.5Z" /></>)
export const Pulse = I(<path d="M3 12h4l2.5-6 5 12 2.5-6H21" />)
export const Info = I(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.6v.1" /></>)
export const Scan = I(<><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><path d="M4 12h16" /></>)
export const Search = I(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>)
export const Locate = I(<><circle cx="12" cy="12" r="3.2" /><circle cx="12" cy="12" r="7.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22" /></>)
export const ChevronDown = I(<path d="m6 9 6 6 6-6" />)
export const Mirror = I(<><path d="M12 3v18" strokeDasharray="2 2.5" /><path d="M9 7 4 17h5V7ZM15 7l5 10h-5V7Z" /></>)
