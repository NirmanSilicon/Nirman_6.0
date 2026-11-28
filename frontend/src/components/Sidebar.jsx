import { Archive, Clapperboard, Gauge, Layers3, RadioTower } from "lucide-react";

const items = [
  { id: "studio", label: "Experiment studio", icon: Clapperboard },
  { id: "playback", label: "Playback lab", icon: RadioTower },
  { id: "intelligence", label: "Segment intelligence", icon: Layers3 },
  { id: "analytics", label: "Analytics", icon: Gauge },
  { id: "archive", label: "Experiment archive", icon: Archive }
];

export default function Sidebar({ active, onChange }) {
  return (
    <aside className="flex w-full flex-col border-b border-imdb-line bg-[#1b1b1b] lg:min-h-screen lg:w-[244px] lg:border-b-0 lg:border-r">
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:pt-5" aria-label="Main navigation">
        {items.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => onChange(id)} className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-left text-[13px] font-medium transition-colors ${active === id ? "bg-[#302b18] text-imdb-gold" : "text-imdb-silver hover:bg-[#292929] hover:text-imdb-white"}`} aria-current={active === id ? "page" : undefined}>
            <Icon size={17} />{label}
          </button>
        ))}
      </nav>
    </aside>
  );
}