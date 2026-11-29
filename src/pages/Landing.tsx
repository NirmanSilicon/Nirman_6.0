import { useEffect, useMemo, useState } from 'react';
import {
  LuArrowRight, LuSatellite, LuRadar, LuCalculator, LuHandshake, LuTrendingUp, LuFactory, LuFlame, LuWheat, LuShirt, LuFlaskConical,
  LuScroll, LuDroplets, LuWind, LuSun, LuBuilding2, LuThermometerSun, LuCloudSun, LuActivity, LuThermometer, LuRoute, LuCalculator as LuCalc, LuShieldCheck as LuShield, LuShieldCheck, LuLeaf, LuIndianRupee, LuPlay, LuMail, LuMapPin, LuMenu, LuX, LuQuote, LuScanLine, LuNetwork, LuThermometerSnowflake, LuWrench, LuLifeBuoy, LuShieldCheck, LuFlaskConical } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Logo } from '../components/ui';
import { allMatches } from '../lib/matching';
import { fmt } from '../lib/util';

function useCountUp(target: number, ms = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); setV(target * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function HeroVisual() {
  return (
    <div className="relative w-full aspect-[16/11] max-w-[620px] mx-auto">
      <svg viewBox="0 0 620 426" className="w-full h-full" role="img" aria-label="Animated illustration: waste heat from a steel plant flows through a pipeline to a food-processing plant">
        <defs>
          <linearGradient id="hv-pipe" x1="0" x2="1"><stop offset="0" stopColor="#f97316" /><stop offset=".55" stopColor="#fbbf24" /><stop offset="1" stopColor="#22d3ee" /></linearGradient>
          <radialGradient id="hv-glow"><stop offset="0" stopColor="#f97316" stopOpacity=".5" /><stop offset="1" stopColor="#f97316" stopOpacity="0" /></radialGradient>
          <radialGradient id="hv-glow2"><stop offset="0" stopColor="#22d3ee" stopOpacity=".35" /><stop offset="1" stopColor="#22d3ee" stopOpacity="0" /></radialGradient>
          <pattern id="hv-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#16223b" /></pattern>
        </defs>
        <rect width="620" height="426" rx="20" fill="#0a1120" />
        <rect width="620" height="426" rx="20" fill="url(#hv-grid)" />
        {/* satellite scan band */}
        <g opacity=".9">
          <rect x="0" y="0" width="620" height="2" fill="#22d3ee" opacity=".35"><animate attributeName="y" values="0;424;0" dur="9s" repeatCount="indefinite" /></rect>
        </g>
        <g transform="translate(470 40)">
          <rect x="-16" y="-7" width="32" height="14" rx="3" fill="#1c2740" stroke="#3a4867" />
          <rect x="-46" y="-5" width="26" height="10" fill="#164e63" stroke="#22d3ee" strokeWidth=".8" /><rect x="20" y="-5" width="26" height="10" fill="#164e63" stroke="#22d3ee" strokeWidth=".8" />
          <path d="M0 7 L-40 120 L40 120 Z" fill="#22d3ee" opacity=".05" />
          <text x="0" y="-14" textAnchor="middle" fill="#64748b" fontSize="9">thermal scan (simulated)</text>
        </g>
        {/* steel plant */}
        <ellipse cx="130" cy="300" rx="120" ry="70" fill="url(#hv-glow)" />
        <g transform="translate(60 210)">
          <rect x="0" y="60" width="150" height="70" rx="4" fill="#131c2e" stroke="#3a4867" />
          <rect x="18" y="0" width="16" height="62" fill="#1c2740" stroke="#3a4867" /><rect x="46" y="16" width="14" height="46" fill="#1c2740" stroke="#3a4867" />
          <path d="M80 60 L80 34 L104 46 L104 34 L128 46 L128 60" fill="#1c2740" stroke="#3a4867" />
          {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={26 + (i % 2) * 6} cy={-4} r={4 + i} fill="#f97316" opacity=".6" className="heat-particle" style={{ animationDelay: `${i * 0.45}s` }} />)}
          {[0, 1, 2].map((i) => <rect key={i} x={14 + i * 44} y={82} width={26} height={12} rx={2} fill="#f97316" opacity={.35 + i * .15} />)}
          <text x="75" y="150" textAnchor="middle" fill="#fdba74" fontSize="12" fontWeight="600">Steel plant (fictional)</text>
          <text x="75" y="166" textAnchor="middle" fill="#64748b" fontSize="10">exhaust vented today</text>
        </g>
        {/* food plant */}
        <ellipse cx="500" cy="310" rx="110" ry="60" fill="url(#hv-glow2)" />
        <g transform="translate(430 250)">
          <rect x="0" y="30" width="140" height="60" rx="4" fill="#131c2e" stroke="#3a4867" />
          <path d="M0 30 L35 8 L70 30 L105 8 L140 30" fill="#1c2740" stroke="#3a4867" />
          <rect x="16" y="48" width="30" height="42" rx="12" fill="#164e63" stroke="#22d3ee" strokeWidth=".8" />
          <rect x="56" y="48" width="30" height="42" rx="12" fill="#164e63" stroke="#22d3ee" strokeWidth=".8" />
          <rect x="96" y="48" width="30" height="42" rx="12" fill="#164e63" stroke="#22d3ee" strokeWidth=".8" />
          <text x="70" y="110" textAnchor="middle" fill="#67e8f9" fontSize="12" fontWeight="600">Food processor (fictional)</text>
          <text x="70" y="126" textAnchor="middle" fill="#64748b" fontSize="10">burns gas for 150 °C heat</text>
        </g>
        {/* pipeline */}
        <path id="hv-path" d="M210 300 C 280 300, 300 240, 340 240 S 400 300, 430 300" fill="none" stroke="#1c2740" strokeWidth="14" strokeLinecap="round" />
        <path d="M210 300 C 280 300, 300 240, 340 240 S 400 300, 430 300" fill="none" stroke="url(#hv-pipe)" strokeWidth="4" strokeLinecap="round" opacity=".55" />
        <path d="M210 300 C 280 300, 300 240, 340 240 S 400 300, 430 300" fill="none" stroke="url(#hv-pipe)" strokeWidth="4" strokeLinecap="round" className="flow-line" />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} r="4" fill="#fde68a"><animateMotion dur="3.2s" begin={`${i * 0.8}s`} repeatCount="indefinite"><mpath href="#hv-path" /></animateMotion>
            <animate attributeName="fill" values="#fb923c;#fde68a;#67e8f9" dur="3.2s" begin={`${i * 0.8}s`} repeatCount="indefinite" /></circle>
        ))}
        {/* data chips */}
        <g transform="translate(232 150)"><rect width="118" height="44" rx="8" fill="#0f172a" stroke="#7c2d12" /><text x="10" y="18" fill="#94a3b8" fontSize="9.5">Exhaust stream</text><text x="10" y="34" fill="#fdba74" fontSize="13" fontWeight="600">420 °C · 6.2 MW</text></g>
        <g transform="translate(366 150)"><rect width="104" height="44" rx="8" fill="#0f172a" stroke="#155e75" /><text x="10" y="18" fill="#94a3b8" fontSize="9.5">Match score</text><text x="10" y="34" fill="#67e8f9" fontSize="13" fontWeight="600">92 / 100 *</text></g>
        <g transform="translate(286 330)"><rect width="110" height="34" rx="8" fill="#0f172a" stroke="#283552" /><text x="55" y="21" textAnchor="middle" fill="#cbd5e1" fontSize="11">8 km · indirect loop</text></g>
        <text x="610" y="414" textAnchor="end" fill="#475569" fontSize="9">* simulated demo result, fictional facilities</text>
      </svg>
    </div>
  );
}

const STEPS = [
  { k: 'DISCOVER', icon: <LuSatellite />, t: 'Find heat', d: 'Registered sources plus satellite and open geodata surface where industrial heat is likely to exist.' },
  { k: 'ANALYSE', icon: <LuScanLine />, t: 'Profile streams', d: 'Temperature, power, schedule, contaminants and existing recovery — with data gaps flagged, not hidden.' },
  { k: 'MATCH', icon: <LuRadar />, t: 'Screen pairs', d: 'Hard technical gates reject unsuitable pairs; survivors get an explainable 0–100 compatibility score.' },
  { k: 'CONNECT', icon: <LuHandshake />, t: 'Start a conversation', d: 'Connection requests, data requests and term-sheet drafts between plant teams — in one thread.' },
  { k: 'OPTIMISE', icon: <LuTrendingUp />, t: 'Estimate & track', d: 'Preliminary payback, CO₂ and savings estimates, then verified impact once a project goes live.' },
];
const INDUSTRIES = [
  { i: <LuFactory />, n: 'Steel', r: 'Reheating, coke-oven, sinter exhaust', s: true },
  { i: <LuFlame />, n: 'Cement', r: 'Kiln & clinker-cooler exhaust', s: true },
  { i: <LuFlaskConical />, n: 'Chemicals', r: 'Boiler stacks · reactor preheat', s: true, c: true },
  { i: <LuWheat />, n: 'Food processing', r: 'Cooking, pasteurisation, CIP', c: true },
  { i: <LuShirt />, n: 'Textiles', r: 'Dyeing & washing hot water', c: true },
  { i: <LuScroll />, n: 'Paper mills', r: 'Dryer-section steam', c: true },
  { i: <LuWind />, n: 'Industrial drying', r: 'Hot air for drying & curing', c: true },
  { i: <LuDroplets />, n: 'Water heating', r: 'Process water, HVAC reheat', c: true },
  { i: <LuBuilding2 />, n: 'Buildings & campuses', r: 'Hospitals, hotels, townships: hot water & absorption cooling', c: true },
];

export default function Landing() {
  const { go, state, update, user, toast } = useApp();
  const [menu, setMenu] = useState(false);
  const stats = useMemo(() => {
    const ms = allMatches(state.sources, state.demands, state.facilities);
    const viable = ms.filter((m) => m.verdict === 'strong' || m.verdict === 'possible');
    const mw = state.sources.reduce((s, x) => s + (x.powerKW ?? 0), 0) / 1000;
    return { facilities: state.facilities.length, mw, matches: viable.length, hotspots: state.hotspots.filter((h) => h.status !== 'dismissed').length };
  }, [state]);
  const a = useCountUp(stats.facilities), b = useCountUp(stats.mw), c = useCountUp(stats.matches), d = useCountUp(stats.hotspots);

  const demoLogin = (route: 'map' | 'overview' | 'availability' | 'matching' | 'infrastructure' | 'feasibility' | 'heatloss' | 'shutdowns' | 'maintenance' | 'continuity' | 'verify' | 'engineering', guided = false) => {
    if (!user) update((s) => ({ ...s, currentUserId: 'u-arjun' }));
    if (guided) { try { sessionStorage.setItem('hb-tour', '0'); } catch { /* ignore */ } }
    go(route);
    if (!user) toast('Signed in as demo account: Arjun Mehta (Ironvale Steel Works — fictional)', 'info');
  };
  const scrollTo = (id: string) => { setMenu(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };

  return (
    <div className="min-h-full bg-ink-950 overflow-x-hidden">
      <div className="bg-ink-900 border-b border-ink-700 text-center text-[11px] text-slate-400 py-1.5 px-4">
        Hackathon MVP · all companies, people and figures shown are <span className="text-heat-300">fictional demo data</span> · satellite layers are <span className="text-violet-300">simulated</span>
      </div>
      <nav className="sticky top-0 z-40 bg-ink-950/80 backdrop-blur border-b border-ink-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-6">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2.5 cursor-pointer"><Logo /><span className="font-display font-bold tracking-wide text-white">HEATBRIDGE</span></button>
          <div className="hidden md:flex items-center gap-1 text-sm text-slate-400">
            {[['how', 'How it works'], ['features', 'Features'], ['industries', 'Industries'], ['satellite', 'Satellite intelligence'], ['benefits', 'Benefits']].map(([id, l]) => (
              <button key={id} onClick={() => scrollTo(id)} className="px-3 py-1.5 rounded-lg hover:text-white hover:bg-ink-800 cursor-pointer">{l}</button>))}
          </div>
          <div className="ml-auto hidden sm:flex items-center gap-2">
            {user ? <Button variant="primary" onClick={() => go('overview')}>Open dashboard <LuArrowRight /></Button> : <>
              <Button variant="ghost" onClick={() => go('login')}>Log in</Button>
              <Button variant="primary" onClick={() => go('signup')}>Get Started</Button></>}
          </div>
          <button className="sm:hidden ml-auto p-2 text-slate-300 cursor-pointer" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <LuX size={22} /> : <LuMenu size={22} />}</button>
        </div>
        {menu && (
          <div className="sm:hidden border-t border-ink-800 px-4 py-3 flex flex-col gap-1">
            {[['how', 'How it works'], ['industries', 'Industries'], ['satellite', 'Satellite intelligence'], ['benefits', 'Benefits']].map(([id, l]) => (
              <button key={id} onClick={() => scrollTo(id)} className="text-left px-3 py-2 rounded-lg text-slate-300 hover:bg-ink-800 cursor-pointer">{l}</button>))}
            <div className="flex gap-2 pt-2"><Button className="flex-1" onClick={() => go('login')}>Log in</Button><Button className="flex-1" variant="primary" onClick={() => go('signup')}>Get Started</Button></div>
          </div>
        )}
      </nav>

      {/* HERO */}
      <header className="relative">
        <div className="absolute inset-0 grid-bg opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="absolute -top-40 left-1/4 w-[600px] h-[600px] rounded-full bg-ember-500/10 blur-3xl" />
        <div className="absolute top-20 right-0 w-[400px] h-[400px] rounded-full bg-cool-500/10 blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-16 grid lg:grid-cols-[1.05fr_1fr] gap-12 items-center">
          <div className="rise">
            <Badge tone="heat" className="mb-5"><LuFlame /> Industrial heat-exchange discovery &amp; matching</Badge>
            <h1 className="font-display text-[40px] sm:text-[56px] leading-[1.02] font-bold text-white">
              Your Waste Heat Could Be <span className="bg-gradient-to-r from-heat-300 via-heat-500 to-cool-300 bg-clip-text text-transparent">Someone Else's Energy.</span>
            </h1>
            <p className="mt-5 text-lg text-slate-300 max-w-xl">Discover hidden industrial energy opportunities. Connect unused thermal resources with industries that need them.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="primary" size="lg" onClick={() => go(user ? 'overview' : 'signup')}>Get Started <LuArrowRight /></Button>
              <Button variant="outline" size="lg" onClick={() => demoLogin('map')}><LuNetwork /> Explore the Network</Button>
            </div>
            <button onClick={() => demoLogin('overview', true)} className="mt-4 inline-flex items-center gap-2 text-sm text-cool-300 hover:text-cool-400 cursor-pointer">
              <span className="w-7 h-7 rounded-full grid place-items-center bg-cool-400/15 border border-cool-400/40"><LuPlay size={13} /></span>
              Judges: start the 3-minute guided demo
            </button>
            <p className="mt-6 text-xs text-slate-500 max-w-lg">HEATBRIDGE is a software discovery, analysis and networking platform. It does not physically capture, transport or distribute heat.</p>
          </div>
          <HeroVisual />
        </div>

        {/* stats */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <div className="panel grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-ink-700/70">
            {[[fmt(a), 'Facilities in demo region'], [`${fmt(b, 1)} MW`, 'Registered waste-heat streams'], [fmt(c), 'Viable pairs screened'], [fmt(d), 'Active thermal hotspots']].map(([v, l], i) => (
              <div key={i} className="p-5">
                <div className="font-display text-3xl font-semibold text-white tabular">{v}</div>
                <div className="text-xs text-slate-400 mt-1">{l}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live from the demo dataset in this browser · fictional data, hotspots simulated</div>
        </div>
      </header>

      {/* HOW IT WORKS */}
      <section id="how" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 scroll-mt-20">
        <p className="text-[11px] uppercase tracking-[.2em] text-heat-400 font-semibold">How it works</p>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2 max-w-2xl">Not a directory of factories. An opportunity engine.</h2>
        <div className="mt-10 grid md:grid-cols-5 gap-3">
          {STEPS.map((s, i) => (
            <div key={s.k} className="panel p-5 relative group hover:border-heat-500/40 transition">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl grid place-items-center bg-gradient-to-br from-ember-500/20 to-cool-500/20 text-heat-300 text-lg">{s.icon}</span>
                <span className="font-mono text-[10px] text-slate-500">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <div className="mt-4 font-display text-xs tracking-[.2em] font-bold text-heat-400">{s.k}</div>
              <div className="mt-1 text-white font-medium">{s.t}</div>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{s.d}</p>
              {i < 4 && <LuArrowRight className="hidden md:block absolute -right-[14px] top-1/2 -translate-y-1/2 text-ink-500 z-10" />}
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 scroll-mt-20">
        <p className="text-[11px] uppercase tracking-[.2em] text-cool-300 font-semibold">Engineering depth</p>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2 max-w-2xl">Ten checks that turn a match into a safe, bankable project.</h2>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { i: <LuActivity />, t: 'Real-time heat availability', d: 'Track temperature, thermal power and operating hours of every stream.', r: 'availability' as const },
            { i: <LuThermometer />, t: 'Heat-grade compatibility', d: 'Check whether the available heat can meet the buyer’s process temperature.', r: 'matching' as const },
            { i: <LuRoute />, t: 'Infrastructure feasibility', d: 'Estimate pipeline route, installation cost and thermal losses.', r: 'infrastructure' as const },
            { i: <LuCalc />, t: 'Dynamic financial calculator', d: 'CAPEX, OPEX, ROI, payback and carbon savings, recalculated live.', r: 'feasibility' as const },
            { i: <LuShield />, t: 'Reliability score', d: 'Can the supplier provide heat consistently, when it is needed?', r: 'availability' as const },
            { i: <LuThermometerSnowflake />, t: 'Heat loss predictor', d: 'Predict heat lost in the pipe by distance, insulation, laying method and monsoon.', r: 'heatloss' as const },
            { i: <LuFlaskConical />, t: 'Engineering feasibility & profit', d: 'Safety → distance → loss → temperature → power → economics gates, LCOH, IRR, margin split and a shared-trunk network mode.', r: 'engineering' as const },
            { i: <LuWrench />, t: 'Maintenance tracker', d: 'Due dates for exchangers, pipes and pumps, plus the heat lost when cleaning is late.', r: 'maintenance' as const },
            { i: <LuLifeBuoy />, t: 'Supply continuity & shutdowns', d: 'Shutdown history, 30-day forecast and buyer alerts, rolled into a risk score and a plan to keep heat flowing.', r: 'continuity' as const },
            { i: <LuShieldCheck />, t: 'Fake-registration check', d: 'GSTIN, duplicates and webmail checks, plus heat claims verified against pollution-board stack reports and fuel use.', r: 'verify' as const },
          ].map((x, i) => (
            <button key={x.t} onClick={() => demoLogin(x.r)} className="panel p-5 text-left hover:border-cool-400/50 transition cursor-pointer group">
              <div className="flex items-center justify-between"><span className="w-10 h-10 rounded-xl grid place-items-center bg-cool-400/10 text-cool-300 text-lg">{x.i}</span><span className="font-mono text-[10px] text-slate-500">{String(i + 1).padStart(2, '0')}</span></div>
              <div className="mt-4 text-white font-medium">{x.t}</div>
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{x.d}</p>
              <div className="mt-3 text-xs text-cool-300 opacity-0 group-hover:opacity-100 transition flex items-center gap-1">Open in demo <LuArrowRight /></div>
            </button>
          ))}
        </div>
      </section>

      {/* INDUSTRIES */}
      <section id="industries" className="bg-ink-900/50 border-y border-ink-800 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <p className="text-[11px] uppercase tracking-[.2em] text-cool-300 font-semibold">Industries we support</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2">Heat-hungry neighbours, heat-rich neighbours.</h2>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {INDUSTRIES.map((x) => (
              <div key={x.n} className="panel p-5 flex gap-4 items-start">
                <span className="text-2xl text-slate-300 mt-0.5">{x.i}</span>
                <div>
                  <div className="text-white font-medium">{x.n}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{x.r}</div>
                  <div className="flex gap-1.5 mt-2.5">{x.s && <Badge tone="heat">Supplier</Badge>}{x.c && <Badge tone="cool">Consumer</Badge>}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SATELLITE */}
      <section id="satellite" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 grid lg:grid-cols-2 gap-12 items-center scroll-mt-20">
        <div>
          <p className="text-[11px] uppercase tracking-[.2em] text-violet-300 font-semibold">Satellite industrial intelligence</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2">Most factories will never register. We look for them anyway.</h2>
          <p className="mt-4 text-slate-300 leading-relaxed">HEATBRIDGE is designed to combine open industrial-footprint data (such as OpenStreetMap land-use) with public thermal-infrared imagery (such as Landsat 8/9 TIRS or ECOSTRESS) to flag industrial clusters and surface-temperature anomalies worth investigating.</p>
          <div className="mt-6 panel p-4 border-violet-500/30 text-sm text-slate-300 leading-relaxed">
            <div className="flex items-center gap-2 text-violet-200 font-medium mb-1"><LuShieldCheck /> What satellites can and cannot tell us</div>
            Thermal imagery shows <em>surface-temperature anomalies</em> — a lead for investigation. It cannot establish exhaust temperature, usable thermal power, gas composition or recoverability. In this MVP every hotspot is <span className="text-violet-300">simulated</span> and carries its source, date, confidence and verification status.
          </div>
          <Button className="mt-6" variant="outline" onClick={() => { if (!user) update((s) => ({ ...s, currentUserId: 'u-kavya' })); go('satellite'); }}>Open Satellite Intelligence <LuArrowRight /></Button>
        </div>
        <div className="panel p-3">
          <svg viewBox="0 0 400 280" className="w-full rounded-lg" role="img" aria-label="Illustrative simulated thermal anomaly grid">
            <rect width="400" height="280" fill="#0a1120" />
            {Array.from({ length: 20 * 14 }).map((_, i) => {
              const x = i % 20, y = Math.floor(i / 20);
              const h = Math.max(0, 1 - Math.hypot(x - 6, y - 5) / 4) + Math.max(0, 1 - Math.hypot(x - 15, y - 9) / 3) * 0.7 + Math.max(0, 1 - Math.hypot(x - 13, y - 3) / 2) * 0.4;
              const col = h > .75 ? '#ef4444' : h > .45 ? '#f97316' : h > .2 ? '#7c2d12' : '#111a2e';
              return <rect key={i} x={x * 20} y={y * 20} width={19} height={19} fill={col} opacity={.85} />;
            })}
            <circle cx="125" cy="105" r="46" fill="none" stroke="#fde68a" strokeDasharray="4 4" />
            <text x="125" y="48" textAnchor="middle" fill="#fde68a" fontSize="10">Cluster A · conf. high</text>
            <circle cx="305" cy="185" r="34" fill="none" stroke="#c4b5fd" strokeDasharray="4 4" />
            <text x="305" y="238" textAnchor="middle" fill="#c4b5fd" fontSize="10">Unregistered · conf. medium</text>
            <text x="392" y="272" textAnchor="end" fill="#64748b" fontSize="9">Illustrative · simulated LST anomaly grid</text>
          </svg>
        </div>
      </section>

      {/* BENEFITS */}
      <section id="benefits" className="bg-ink-900/50 border-y border-ink-800 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
          <p className="text-[11px] uppercase tracking-[.2em] text-heat-400 font-semibold">Benefits</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2">Value on both sides of the fence.</h2>
          <div className="mt-10 grid md:grid-cols-3 gap-4">
            {[
              { i: <LuIndianRupee />, t: 'For heat suppliers', b: ['Turn vented heat into a revenue line', 'Know which neighbours could use it — before investing', 'ESG reporting on heat you already produce'] },
              { i: <LuFlame />, t: 'For heat consumers', b: ['Cut fuel bills for process heat', 'Hedge against fuel-price swings', 'Explainable screening before costly studies'] },
              { i: <LuLeaf />, t: 'For regions & planners', b: ['Map industrial symbiosis potential', 'Prioritise clusters for heat networks', 'Track estimated vs verified CO₂ avoided'] },
            ].map((x) => (
              <div key={x.t} className="panel p-6">
                <span className="text-2xl text-heat-400">{x.i}</span>
                <h3 className="font-display text-lg text-white mt-3">{x.t}</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-300">{x.b.map((l) => <li key={l} className="flex gap-2"><span className="text-cool-300">→</span>{l}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[11px] uppercase tracking-[.2em] text-cool-300 font-semibold">From the demo network</p>
            <h2 className="font-display text-3xl font-semibold text-white mt-2">What (fictional) plant teams say</h2>
          </div>
          <Badge tone="slate">Fictional demo testimonials — not real customers</Badge>
        </div>
        <div className="mt-8 grid md:grid-cols-3 gap-4">
          {[
            ['We had a 310 °C gas stream we were cooling with water sprays. The match explanation told our board exactly which checks to fund first.', 'Rahul Verma', 'Head of Utilities, Granite Ridge Cement (fictional)'],
            ['What I liked: it rejected a pairing I assumed was perfect, and showed the temperature maths for why.', 'Priya Nair', 'Plant Head, Sunrise Agro Foods (fictional)'],
            ['The hotspot layer helped us find a foundry zone that had never been in any energy database.', 'Dr. Kavya Rao', 'Industrial Energy Analyst (fictional)'],
          ].map(([q, n, r]) => (
            <figure key={n} className="panel p-6">
              <LuQuote className="text-heat-500" size={22} />
              <blockquote className="mt-3 text-slate-200 leading-relaxed">“{q}”</blockquote>
              <figcaption className="mt-4 text-sm"><div className="text-white font-medium">{n}</div><div className="text-slate-500 text-xs">{r}</div></figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="panel p-8 sm:p-12 relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-ember-500/15 blur-3xl" />
          <div className="absolute -left-20 -bottom-20 w-80 h-80 rounded-full bg-cool-500/10 blur-3xl" />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-3xl font-semibold text-white">Find out who could use your heat.</h2>
              <p className="text-slate-400 mt-2">Your authorised signatory registers the company; colleagues join with their work email and the company access code.</p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <Button variant="primary" size="lg" onClick={() => go(user ? 'sources' : 'signup')}>Get Started</Button>
              <Button variant="outline" size="lg" onClick={() => demoLogin('overview', true)}><LuPlay /> Guided demo</Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-800 bg-ink-900/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2.5"><Logo /><span className="font-display font-bold text-white">HEATBRIDGE</span></div>
            <p className="mt-3 text-slate-400">Turning Industrial Waste Heat into Someone Else's Energy.</p>
          </div>
          <div>
            <div className="text-white font-medium mb-3">Platform</div>
            <ul className="space-y-2 text-slate-400">
              {([['Smart Matching', 'matching'], ['Satellite Intelligence', 'satellite'], ['Network Map', 'map'], ['Feasibility Calculator', 'feasibility']] as const).map(([l, r]) => (
                <li key={r}><button className="hover:text-white cursor-pointer" onClick={() => (user ? go(r) : go('login'))}>{l}</button></li>))}
            </ul>
          </div>
          <div>
            <div className="text-white font-medium mb-3">Company</div>
            <ul className="space-y-2 text-slate-400">
              <li><button className="hover:text-white cursor-pointer" onClick={() => scrollTo('how')}>How it works</button></li>
              <li><button className="hover:text-white cursor-pointer" onClick={() => go('login')}>Log in</button></li>
              <li><button className="hover:text-white cursor-pointer" onClick={() => go('signup')}>Create account</button></li>
            </ul>
          </div>
          <div>
            <div className="text-white font-medium mb-3">Contact</div>
            <ul className="space-y-2 text-slate-400">
              <li className="flex items-center gap-2"><LuMail /> <a className="hover:text-white" href="mailto:hello@heatbridge.example">hello@heatbridge.example</a></li>
              <li className="flex items-center gap-2"><LuMapPin /> Placeholder address — demo project</li>
              <li><button className="hover:text-white cursor-pointer" onClick={() => { navigator.clipboard?.writeText('hello@heatbridge.example').then(() => toast('Email address copied'), () => toast('Copy not available here', 'warn')); }}>Copy email address</button></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-ink-800 py-5 text-center text-xs text-slate-500 px-4">
          © {new Date().getFullYear()} HEATBRIDGE hackathon MVP · All facilities, people, testimonials and satellite observations are fictional or simulated · No real partnerships implied · Estimates are not engineering advice.
        </div>
      </footer>
    </div>
  );
}
