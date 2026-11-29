import { useMemo, useState } from 'react';
import { LuDownload, LuLeaf, LuFlame, LuIndianRupee, LuHandshake, LuShieldCheck, LuSatellite, LuFileSpreadsheet } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Button, Card, DataTag, Notice, PageHeader, Stat, Tabs } from '../components/ui';
import { AreaChart, BarChart, Donut } from '../components/charts';
import { allMatches } from '../lib/matching';
import { computeFeasibility, inputsFromMatch } from '../lib/feasibility';
import { FUELS, INDUSTRY_COLORS, fmt, inr, saveFile } from '../lib/util';
import { reportToPdf, type ReportData } from '../lib/report';

const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];

export default function Sustainability() {
  const { state, toast } = useApp();
  const [scope, setScope] = useState<'all' | 'verified' | 'potential'>('all');

  const d = useMemo(() => {
    const ms = allMatches(state.sources, state.demands, state.facilities).filter((m) => m.verdict === 'strong' || m.verdict === 'possible');
    // best supplier per demand to avoid double counting one consumer
    const best = new Map<string, (typeof ms)[number]>();
    for (const m of ms) if (!best.has(m.demandId) || best.get(m.demandId)!.score < m.score) best.set(m.demandId, m);
    const pot = [...best.values()].map((m) => ({ m, f: computeFeasibility(inputsFromMatch(m)) }));
    const potMWh = pot.reduce((s, x) => s + x.f.usefulMWh, 0), potCO2 = pot.reduce((s, x) => s + x.f.co2t, 0), potINR = pot.reduce((s, x) => s + x.f.savingsINR, 0);
    const done = state.collaborations.filter((c) => c.status === 'completed');
    const verMWh = done.reduce((s, c) => s + c.heatMWhPerYear, 0);
    const verCO2 = done.reduce((s, c) => { const dem = state.demands.find((x) => x.facilityId === c.consumerFacilityId); const fuel = dem?.fuel ?? 'coal'; return s + (c.heatMWhPerYear / 0.85) * FUELS[fuel].kgPerKWh; }, 0);
    const verINR = done.reduce((s, c) => { const dem = state.demands.find((x) => x.facilityId === c.consumerFacilityId); return s + c.heatMWhPerYear * 1000 * FUELS[dem?.fuel ?? 'coal'].costPerKWhTh; }, 0);
    const monthly = MONTHS.map((m, i) => {
      const season = 1 + 0.08 * Math.sin((i / 12) * Math.PI * 2);
      const ramp = i >= 6 ? 1 : 0.33 + (i / 6) * 0.25; // col-1 commissioned Jun 2026
      const v1 = (18400 / 12) * season * (i >= 7 ? 1 : 0) , v2 = (6100 / 12) * season;
      return { m, verified: Math.round(v1 + v2), potential: Math.round((potMWh / 12) * ramp * season * (i >= 6 ? 1 : 0.6)) };
    });
    const byInd = new Map<string, number>();
    for (const x of pot) byInd.set(x.m.supplier.industry, (byInd.get(x.m.supplier.industry) ?? 0) + x.f.usefulMWh);
    const byCat = new Map<string, number>();
    for (const x of pot) byCat.set(x.m.demand.category, (byCat.get(x.m.demand.category) ?? 0) + x.f.co2t);
    const opps = state.hotspots.filter((h) => h.status !== 'dismissed').length + state.clusters.length;
    return { pot, potMWh, potCO2, potINR, verMWh, verCO2: verCO2 / 1000, verINR, potentialCount: ms.length, verifiedCount: done.length, monthly, byInd, byCat, opps };
  }, [state]);

  const showV = scope !== 'potential', showP = scope !== 'verified';
  const reportData = (): ReportData => ({
    title: 'Regional Sustainability Impact Summary', subtitle: 'Varuna Industrial Corridor (fictional demo region)', generated: new Date().toLocaleString('en-IN'), ref: `HB-SUS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`, score: 'n/a',
    sections: [
      { title: 'Status of this document', bullets: ['Fictional demo data. "Verified" figures come from fictional demo M&V records. "Estimated" figures are preliminary screening estimates. Monthly trends are simulated.'] },
      { title: 'Verified exchanges (demo records)', rows: [['Completed exchanges', String(d.verifiedCount)], ['Heat recovered', `${fmt(d.verMWh)} MWh/yr`], ['Energy cost avoided', `${inr(d.verINR)} /yr`], ['CO₂ avoided', `${fmt(d.verCO2)} t/yr`]] },
      { title: 'Potential exchanges (estimated)', rows: [['Viable pairs screened', String(d.potentialCount)], ['Best pair per consumer', String(d.pot.length)], ['Recoverable heat', `${fmt(d.potMWh)} MWh/yr`], ['Energy savings', `${inr(d.potINR)} /yr`], ['CO₂ avoided', `${fmt(d.potCO2)} t/yr`]] },
      { title: 'Opportunities discovered', rows: [['Clusters + active hotspots (simulated)', String(d.opps)]] },
      { title: 'Estimated potential by pair', rows: d.pot.map((x) => [`${x.m.supplier.name} → ${x.m.consumer.name}`, `${fmt(x.f.usefulMWh)} MWh/yr · ${fmt(x.f.co2t)} t CO₂ · ${x.m.score}/100 (sim.)`] as [string, string]) },
      { title: 'Method', bullets: ['Potential = best-scoring viable source per consumer demand, using calculator defaults (see Feasibility Calculator).', 'CO₂ factors are typical defaults per kWh of fuel; replace with site-specific factors for any claim.'] },
    ],
  });
  const dlCSV = async () => {
    const rows = [['type', 'supplier', 'consumer', 'heat_MWh_per_yr', 'co2_t_per_yr', 'savings_INR_per_yr', 'data_status'],
      ...state.collaborations.filter((c) => c.status === 'completed').map((c) => ['verified_exchange', state.facilities.find((f) => f.id === c.supplierFacilityId)?.name, state.facilities.find((f) => f.id === c.consumerFacilityId)?.name, c.heatMWhPerYear, '', '', 'verified (fictional demo M&V record)']),
      ...d.pot.map((x) => ['potential_exchange', x.m.supplier.name, x.m.consumer.name, Math.round(x.f.usefulMWh), Math.round(x.f.co2t), Math.round(x.f.savingsINR), 'estimated']),
      ...d.monthly.map((m) => ['monthly_trend', m.m, '', m.verified, '', '', 'simulated'])];
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const res = await saveFile('heatbridge-sustainability.csv', csv);
    toast(res === 'declined' ? 'Download cancelled' : 'CSV ready', res === 'declined' ? 'info' : 'ok');
  };
  const dlPDF = async () => {
    try { const b = await reportToPdf(reportData()); const res = await saveFile('heatbridge-sustainability-report.pdf', new Blob([b as BlobPart], { type: 'application/pdf' })); toast(res === 'declined' ? 'Download cancelled' : 'PDF ready', res === 'declined' ? 'info' : 'ok'); }
    catch { toast('Could not create the PDF', 'err'); }
  };

  return (
    <>
      <PageHeader eyebrow="Impact" title="Sustainability Reports" subtitle="Environmental impact of verified exchanges and estimated potential across the network."
        actions={<><Button onClick={dlCSV}><LuFileSpreadsheet /> Download CSV</Button><Button variant="primary" onClick={dlPDF}><LuDownload /> Download PDF report</Button></>} />
      <Notice tone="cool" className="mb-4">Every figure is tagged: <DataTag kind="verified" /> = from completed exchanges (fictional demo M&V records) · <DataTag kind="estimated" /> = screening estimates · <DataTag kind="simulated" /> = synthetic trend data.</Notice>
      <div className="mb-4"><Tabs value={scope} onChange={setScope} tabs={[{ id: 'all', label: 'All' }, { id: 'verified', label: 'Verified only' }, { id: 'potential', label: 'Potential only' }]} /></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {showV && <Stat icon={<LuFlame />} accent="cool" label="Heat recovered" value={fmt(d.verMWh)} unit="MWh/yr" tag={<DataTag kind="verified" />} />}
        {showV && <Stat icon={<LuLeaf />} accent="green" label="CO₂ avoided" value={fmt(d.verCO2)} unit="t/yr" tag={<DataTag kind="verified" />} hint="derived from verified heat × fuel factor" />}
        {showV && <Stat icon={<LuShieldCheck />} accent="green" label="Verified exchanges" value={d.verifiedCount} tag={<DataTag kind="verified" />} />}
        {showV && <Stat icon={<LuIndianRupee />} label="Energy cost avoided" value={inr(d.verINR)} unit="/yr" tag={<DataTag kind="estimated" />} />}
        {showP && <Stat icon={<LuFlame />} label="Recoverable heat potential" value={fmt(d.potMWh)} unit="MWh/yr" tag={<DataTag kind="estimated" />} />}
        {showP && <Stat icon={<LuLeaf />} accent="green" label="CO₂ avoidable" value={fmt(d.potCO2)} unit="t/yr" tag={<DataTag kind="estimated" />} />}
        {showP && <Stat icon={<LuHandshake />} accent="cool" label="Potential exchanges" value={d.potentialCount} unit="viable pairs" tag={<DataTag kind="simulated" />} />}
        {showP && <Stat icon={<LuSatellite />} accent="violet" label="Opportunities discovered" value={d.opps} unit="clusters + hotspots" tag={<DataTag kind="simulated" />} />}
      </div>
      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-4 mt-4">
        <Card title="Monthly trend — heat recovered" subtitle="MWh per month, last 12 months" action={<DataTag kind="simulated" />}>
          <AreaChart data={d.monthly} xKey="m" series={[...(showV ? [{ key: 'verified', label: 'Verified exchanges', color: '#22d3ee' }] : []), ...(showP ? [{ key: 'potential', label: 'Potential pipeline', color: '#f59e0b', dashed: true }] : [])]} height={240} unit=" MWh" />
        </Card>
        <Card title="Annual impact" subtitle="t CO₂ avoided per year" action={<DataTag kind="estimated" />}>
          <BarChart data={[{ y: '2025', v: Math.round(d.verCO2 * 0.08), p: 0 }, { y: '2026', v: Math.round(d.verCO2 * 0.62), p: 0 }, { y: '2027 (proj.)', v: Math.round(d.verCO2), p: Math.round(d.potCO2 * 0.3) }, { y: '2028 (proj.)', v: Math.round(d.verCO2), p: Math.round(d.potCO2 * 0.6) }]} xKey="y"
            series={[...(showV ? [{ key: 'v', label: 'From verified', color: '#22d3ee' }] : []), ...(showP ? [{ key: 'p', label: 'If potential realised', color: '#f59e0b' }] : [])]} height={240} />
        </Card>
      </div>
      <div className="grid lg:grid-cols-2 gap-4 mt-4">
        <Card title="Recoverable heat by supplier industry" subtitle="MWh/yr, best pair per consumer" action={<DataTag kind="estimated" />}>
          <Donut data={[...d.byInd.entries()].map(([k, v]) => ({ label: k, value: Math.round(v), color: INDUSTRY_COLORS[k] ?? '#94a3b8' }))} center={{ value: fmt(d.potMWh / 1000, 1), label: 'GWh / yr' }} />
        </Card>
        <Card title="CO₂ avoidable by consumer category" subtitle="t/yr" action={<DataTag kind="estimated" />}>
          <BarChart horizontal data={[...d.byCat.entries()].map(([k, v]) => ({ k, v: Math.round(v) }))} xKey="k" series={[{ key: 'v', label: 'CO₂', color: '#34d399' }]} />
        </Card>
      </div>
      <Card title="Verified exchanges" subtitle="Completed collaborations with (fictional) measurement & verification" className="mt-4">
        <div className="overflow-x-auto"><table className="w-full text-sm min-w-[600px]"><thead className="text-xs text-slate-500 text-left"><tr className="border-b border-ink-700">{['Exchange', 'Supplier → consumer', 'Completed', 'Heat (MWh/yr)', 'Verified by'].map((h) => <th key={h} className="py-2.5 pr-4 font-medium">{h}</th>)}</tr></thead>
          <tbody>{state.collaborations.filter((c) => c.status === 'completed').map((c) => <tr key={c.id} className="border-b border-ink-700/50"><td className="py-3 pr-4 text-white">{c.title}</td><td className="pr-4 text-slate-300">{state.facilities.find((f) => f.id === c.supplierFacilityId)?.name} → {state.facilities.find((f) => f.id === c.consumerFacilityId)?.name}</td><td className="pr-4 text-slate-300">{c.completedAt}</td><td className="pr-4 text-white tabular">{fmt(c.heatMWhPerYear)}</td><td className="text-xs text-slate-400">{c.verifiedBy}</td></tr>)}</tbody></table></div>
      </Card>
    </>
  );
}
