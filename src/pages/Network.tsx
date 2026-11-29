import { useMemo, useState } from 'react';
import { LuNetwork, LuFactory, LuBuilding2, LuSnowflake, LuCylinder, LuArrowDown, LuFlame, LuWaves } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Card, DataTag, Notice, PageHeader, Stat, Tabs } from '../components/ui';
import { CONVERTERS, REFERENCE_CLUSTER, clusterModel, crf, e3Avoided, m4Loss, m6Pump, optionAvsB, pipeCapacityMW, pipeCostPerKm, tankM3, trunkDN, withOverrides, type FuelKey } from '../lib/engineering';
import { fmt, inr } from '../lib/util';
import type { HeatDemand, HeatSource } from '../types';

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const DEFAULT_SRC = ['s-iv-reheat', 's-iv-coke'];
const DEFAULT_DEM = ['d-sunrise', 'd-hospital'];

function DemoCluster() {
  const { state } = useApp();
  const d = useMemo(() => withOverrides(state.engOverrides), [state.engOverrides]);
  const fac = (id: string) => state.facilities.find((f) => f.id === id)!;
  const srcs = state.sources.filter((s) => s.powerKW && s.tempC);
  const dems = state.demands.filter((x) => x.powerKW && x.tempC);
  const [sSel, setSSel] = useState<string[]>(DEFAULT_SRC.filter((id) => srcs.some((s) => s.id === id)));
  const [dSel, setDSel] = useState<string[]>(DEFAULT_DEM.filter((id) => dems.some((x) => x.id === id)));
  const [supplyC, setSupplyC] = useState(130);
  const [cascade, setCascade] = useState(true);
  const [hours, setHours] = useState(7000);
  const [storeH, setStoreH] = useState(2);
  const toggle = (arr: string[], id: string, set: (v: string[]) => void) => set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  const res = useMemo(() => {
    const S = srcs.filter((s) => sSel.includes(s.id)), D = dems.filter((x) => dSel.includes(x.id));
    if (!S.length || !D.length) return null;
    // supplier converters: everything becomes loop water at its own fence
    const inputs = S.map((s: HeatSource) => {
      const avail = { no: 1, partial: 0.5, full: 0 }[s.reuse];
      const cw = /cooling/i.test(s.type);
      const conv = cw ? CONVERTERS[3] : s.medium === 'steam' ? CONVERTERS[1] : CONVERTERS[0];
      const floor = s.sulphurBearing ? (s.acidDewPointC ?? 140) + 20 : 60;
      const share = s.medium === 'gas' ? Math.max(0, Math.min(1, ((s.tempC ?? 0) - floor) / Math.max(1, (s.tempC ?? 0) - 60))) : 1;
      const kw = cw ? 0 : (s.powerKW ?? 0) * avail * share * conv.eff;
      return { s, f: fac(s.facilityId), conv, kw, cw, level: cw ? 'lowest' : 'top' };
    });
    // buyers: highest need first (cascade order); boosters for needs above the loop
    const buyers = D.slice().sort((a, b) => (b.tempC ?? 0) - (a.tempC ?? 0)).map((x: HeatDemand) => {
      const need = (x.tempC ?? 0) + 10;
      const booster = need > supplyC - 2;
      const chiller = !!x.isCooling;
      const conv = booster ? CONVERTERS[7] : chiller ? CONVERTERS[6] : CONVERTERS[4];
      const lift = booster ? need - (supplyC - 5) : 0;
      return { x, f: fac(x.facilityId), need, booster, chiller, conv, kw: lift > d.maxLiftK ? 0 : x.powerKW ?? 0, lift, excluded: lift > d.maxLiftK };
    }).filter((b) => b.x);
    const excluded = buyers.filter((b) => b.excluded);
    const served = buyers.filter((b) => !b.excluded);
    if (!served.length) return null;
    const lowest = Math.min(...served.map((b) => b.x.tempC ?? 60));
    const returnC = cascade ? Math.max(35, Math.min(70, lowest - 25)) : 70;
    const dT = supplyC - returnC;
    // cooling water lifted by a heat pump into the lowest level (only up to the return-side need)
    const cwIn = inputs.filter((i) => i.cw).map((i) => { const cop = d.copFactor * (returnC + 25 + 273.15) / Math.max(5, returnC + 25 - ((i.s.tempC ?? 40) - 5)); return { ...i, cop, kw: Math.min((i.s.powerKW ?? 0) * 0.3, 0.25 * buyers.reduce((a, b) => a + b.kw, 0)) * (cop / Math.max(1.01, cop - 1)) }; });
    const all = [...inputs.filter((i) => !i.cw), ...cwIn];
    const supplyKW = all.reduce((a, i) => a + i.kw, 0);
    const demandKW = buyers.reduce((a, b) => a + b.kw, 0);
    const loadKW = Math.min(supplyKW, demandKW);
    // trunk: minimum spanning tree through all member sites (branches off one trunk), × detour factor
    const nodes = [...all.map((i) => ({ id: i.s.id, p: i.f })), ...served.map((b) => ({ id: b.x.id, p: b.f }))];
    const uniq = nodes.filter((n, k) => nodes.findIndex((m) => m.p.id === n.p.id) === k);
    const inTree = [uniq[0]]; const rest = uniq.slice(1); const edges: { a: typeof uniq[0]; b: typeof uniq[0]; km: number }[] = [];
    while (rest.length) {
      let best = { i: 0, from: inTree[0], km: Infinity };
      rest.forEach((r, i) => inTree.forEach((t) => { const k = dist(r.p, t.p); if (k < best.km) best = { i, from: t, km: k }; }));
      const nxt = rest.splice(best.i, 1)[0]; inTree.push(nxt); edges.push({ a: best.from, b: nxt, km: best.km * d.detourFactor });
    }
    const trunkKm = edges.reduce((a, e) => a + e.km, 0);
    const pos: Record<string, number> = { [uniq[0].p.id]: 0 };
    for (const e of edges) pos[e.b.p.id] = (pos[e.a.p.id] ?? 0) + e.km;
    const path = inTree;
    const dn = trunkDN(loadKW / 1000, dT, d);
    const trunkCost = trunkKm * pipeCostPerKm(dn, d);
    const skids = all.reduce((a, i) => a + (i.cw ? i.kw / (i as { cop?: number }).cop! * i.conv.costPerKW : i.kw * i.conv.costPerKW), 0) + buyers.reduce((a, b) => a + (b.booster ? (b.kw / 4) * b.conv.costPerKW : b.kw * b.conv.costPerKW), 0);
    const capex = (trunkCost + skids + d.capex.pumpsLakh * 1e5 * 2) * (1 + d.capex.contingencyPct / 100);
    const loss = m4Loss(dn, trunkKm, supplyC, returnC, d.soilC, false, d);
    const flow = loadKW / (d.cp * dT);
    const id = ({ 50: 54.5, 65: 70.3, 80: 82.5, 100: 107.1, 125: 132.5, 150: 160.3, 200: 210.1, 250: 263, 300: 312.7, 350: 344.4, 400: 393.8, 500: 495 } as Record<number, number>)[dn] / 1000;
    const pump = m6Pump(flow, id, trunkKm, d);
    const sentMWh = (loadKW * 0.8 * hours) / 1000, lossMWh = (loss.kw * hours) / 1000;
    const pumpMWh = (pump.kw * 0.512 * hours) / 1000;
    const boosterMWh = buyers.filter((b) => b.booster).reduce((a, b) => a + (b.kw / 4) * 0.8 * hours / 1000, 0);
    const cwMWh = cwIn.reduce((a, i) => a + (i.kw / i.cop) * 0.8 * hours / 1000, 0);
    const deliveredMWh = sentMWh - lossMWh;
    const avoided = buyers.reduce((a, b) => a + b.kw * e3Avoided(b.x.fuel as FuelKey, b.x.fuelPricePerUnit ?? d.fuels[b.x.fuel as FuelKey].price, b.x.boilerEff ?? d.fuels[b.x.fuel as FuelKey].boilerEff, d), 0) / Math.max(1, demandKW);
    const opex = capex * d.omPct / 100 + (pumpMWh + boosterMWh + cwMWh) * 1000 * d.tariff;
    const price = avoided * d.heatPricePct / 100;
    const cf = deliveredMWh * price - opex;
    const lcoh = (crf(d.discountPct / 100, d.lifeYears) * capex + opex) / Math.max(1, deliveredMWh);
    const dMax = Math.min(d.hardCapKm, d.dMaxConst * Math.sqrt((supplyKW / 1000) * hours / 8000));
    // separate pipes: each buyer from its nearest supplier, sized for its own load at 130/70
    const sep = served.map((b) => { const near = all.filter((i) => !i.cw).sort((a, c) => dist(a.f, b.f) - dist(c.f, b.f))[0] ?? all[0]; const km = dist(near.f, b.f) * d.detourFactor; const dn1 = trunkDN(b.kw / 1000, 60, d); const l = m4Loss(dn1, km, 130, 70, d.soilC, false, d); return { b, km, dn: dn1, cost: km * pipeCostPerKm(dn1, d), lossPct: (l.kw / Math.max(1, b.kw * 0.6)) * 100 }; });
    const sepCost = sep.reduce((a, x) => a + x.cost, 0);
    const sepMWkm = sep.reduce((a, x) => a + (x.b.kw / 1000) * x.km, 0);
    const trunkMWkm = (loadKW / 1000) * trunkKm;
    const shares = served.map((b) => ({ b, mwkm: (b.kw / 1000) * Math.max(0.5, pos[b.f.id] ?? 0) }));
    const totMwkm = shares.reduce((a, x) => a + x.mwkm, 0);
    const cooling = buyers.filter((b) => b.chiller && supplyC >= 70).map((b) => ({ b, coolKW: b.kw * 0.4 * 0.7 }));
    // shared hours without / with storage and with time-of-use pricing
    const hs = Math.min(...all.filter((i) => !i.cw).map((i) => i.s.hoursPerDay ?? 24), 24), hb = Math.max(...served.map((b) => b.x.hoursPerDay ?? 24));
    const days = Math.min(...all.map((i) => i.s.daysPerYear ?? 365), ...served.map((b) => b.x.daysPerYear ?? 365));
    const sharedNo = Math.min(hs, hb) * days;
    const sharedStore = Math.min(Math.max(hs, hb), Math.min(hs, hb) + storeH) * days;
    const sharedTou = Math.min(24, Math.min(Math.max(hs, hb), Math.min(hs, hb) + storeH) + 0.15 * Math.abs(hs - hb)) * days;
    const dumpCooler = all.filter((i) => !i.cw && i.s.returnMaxC != null && returnC > i.s.returnMaxC).map((i) => i.f.name);
    const density = (supplyKW / 1000) / Math.max(0.1, trunkKm);
    return { hs, hb, sharedNo, sharedStore, sharedTou, dumpCooler, density, all, buyers: served, excluded, returnC, dT, supplyKW, demandKW, loadKW, path, trunkKm, dn, trunkCost, skids, capex, lossPct: (loss.kw / Math.max(1, loadKW * 0.6)) * 100, pump, deliveredMWh, avoided, price, cf, payback: cf > 0 ? capex / cf : Infinity, lcoh, dMax, sep, sepCost, sepMWkm, trunkMWkm, shares, totMwkm, cooling, opex, storeMWh: (loadKW / 1000) * storeH };
  }, [srcs, dems, sSel, dSel, supplyC, cascade, hours, storeH, d]); // eslint-disable-line react-hooks/exhaustive-deps

  const levels = [{ name: 'Level 1 · ≥ 140 °C', lo: 140, hi: 999 }, { name: 'Level 2 · 100–140 °C', lo: 100, hi: 140 }, { name: 'Level 3 · 70–100 °C', lo: 70, hi: 100 }, { name: 'Level 4 · 40–70 °C', lo: 0, hi: 70 }];

  return (
    <>
      <Notice tone="amber" className="mb-4">Your cluster from the demo map, screened with the guide’s placeholder costs. Steam, thermal oil and hazardous gas never cross a fence, which also removes most Boilers Act and hazardous-pipeline approvals. Fictional companies.</Notice>

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card className="min-w-0" title="Suppliers on the loop" action={<LuFactory className="text-heat-400" />}>
          <ul className="space-y-1.5">{srcs.map((s) => (
            <li key={s.id}><label className="flex items-center gap-2.5 text-sm cursor-pointer min-w-0"><input type="checkbox" className="accent-amber-500 shrink-0" checked={sSel.includes(s.id)} onChange={() => toggle(sSel, s.id, setSSel)} />
              <span className="text-white shrink-0">{fac(s.facilityId).name}</span><span className="text-slate-500 text-xs truncate min-w-0">{s.label} · {s.tempC} °C · {fmt(s.powerKW)} kW</span></label></li>))}</ul>
        </Card>
        <Card className="min-w-0" title="Buyers on the loop" action={<LuBuilding2 className="text-cool-300" />}>
          <ul className="space-y-1.5">{dems.map((x) => (
            <li key={x.id}><label className="flex items-center gap-2.5 text-sm cursor-pointer min-w-0"><input type="checkbox" className="accent-cyan-400 shrink-0" checked={dSel.includes(x.id)} onChange={() => toggle(dSel, x.id, setDSel)} />
              <span className="text-white shrink-0">{fac(x.facilityId).name}</span><span className="text-slate-500 text-xs truncate min-w-0">{x.process} · {x.tempC} °C · {fmt(x.powerKW)} kW{x.isCooling ? ' · cooling' : ''}</span></label></li>))}</ul>
        </Card>
      </div>

      <Card className="mb-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <label className="block"><div className="flex justify-between text-xs"><span className="text-slate-300">Loop supply temperature</span><span className="text-white tabular">{supplyC} °C</span></div><input type="range" min={70} max={180} step={5} value={supplyC} onChange={(e) => setSupplyC(Number(e.target.value))} className="w-full accent-amber-500" aria-label="Loop supply temperature" /><p className="text-[11px] text-slate-500">Lowest workable: highest common need + approach; boosters serve the rest.</p></label>
          <label className="block"><div className="flex justify-between text-xs"><span className="text-slate-300">Shared hours</span><span className="text-white tabular">{hours.toLocaleString('en-IN')} h/yr</span></div><input type="range" min={2000} max={8760} step={100} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full accent-amber-500" aria-label="Shared hours" /></label>
          <label className="block"><div className="flex justify-between text-xs"><span className="text-slate-300">Storage to bridge shift gaps</span><span className="text-white tabular">{storeH} h</span></div><input type="range" min={0} max={8} step={0.5} value={storeH} onChange={(e) => setStoreH(Number(e.target.value))} className="w-full accent-amber-500" aria-label="Storage hours" /></label>
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" className="accent-amber-500" checked={cascade} onChange={(e) => setCascade(e.target.checked)} /> Cascade buyers (hottest first, return passed down)</label>
        </div>
      </Card>

      {!res ? <Notice>Pick at least one supplier and one buyer.</Notice> : <>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
          <Stat icon={<LuNetwork />} label="Trunk" value={`DN${res.dn}`} hint={`${res.trunkKm.toFixed(1)} km · ${supplyC}/${res.returnC} °C (ΔT ${res.dT} K)`} />
          <Stat icon={<LuFlame />} accent="violet" label="Heat moved" value={fmt(res.loadKW / 1000, 1)} unit="MW" hint={`supply ${fmt(res.supplyKW / 1000, 1)} · demand ${fmt(res.demandKW / 1000, 1)} MW`} />
          <Stat icon={<LuWaves />} accent="cool" label="Loss at min. load" value={res.lossPct.toFixed(1)} unit="%" hint={`pumping ${fmt(res.pump.kw)} kW`} />
          <Stat icon={<LuFactory />} accent="green" label="Cluster capex" value={inr(res.capex)} hint={`payback ${isFinite(res.payback) ? res.payback.toFixed(1) : '—'} yr`} tag={<DataTag kind="estimated" />} />
          <Stat icon={<LuNetwork />} accent="cool" label="Cluster D_max" value={res.dMax.toFixed(1)} unit="km" hint={res.trunkKm <= res.dMax ? `trunk ${res.trunkKm.toFixed(1)} km fits` : `trunk ${res.trunkKm.toFixed(1)} km is longer`} />
        </div>

        <div className="grid xl:grid-cols-[1fr_420px] gap-4 mb-4">
          <Card title="Energy progression through the loop" subtitle="Heat enters once at the top and is used several times on its way down">
            <div className="space-y-2">
              <div className="rounded-xl border border-heat-500/40 bg-heat-500/[.06] p-3"><div className="text-[11px] uppercase tracking-wide text-heat-300 mb-1.5">Into the trunk · at each supplier’s fence</div>
                <div className="flex flex-wrap gap-2">{res.all.map((i) => <span key={i.s.id} className="text-xs rounded-lg bg-ink-900 border border-ink-600 px-2.5 py-1.5"><b className="text-white">{i.f.name.split(' ')[0]}</b> <span className="text-slate-400">{i.s.type.toLowerCase()} → {i.conv.skid.toLowerCase()}</span> <span className="text-heat-300 tabular">+{fmt(i.kw)} kW</span></span>)}</div></div>
              {storeH > 0 && <div className="flex items-center gap-2 text-xs text-cool-200 px-1"><LuCylinder /> Storage tank {fmt(tankM3(res.storeMWh, res.dT, d))} m³ holds {res.storeMWh.toFixed(1)} MWh — evens out shift gaps so the trunk is sized for average load</div>}
              {levels.map((lv) => { const here = res.buyers.filter((b) => b.need >= lv.lo && b.need < lv.hi); return (
                <div key={lv.name}><div className="flex justify-center text-slate-600"><LuArrowDown /></div>
                  <div className={`rounded-xl border p-3 ${here.length ? 'border-cool-400/40 bg-cool-400/[.05]' : 'border-ink-700 opacity-60'}`}><div className="text-[11px] uppercase tracking-wide text-cool-300 mb-1.5">{lv.name}</div>
                    {here.length ? <div className="flex flex-wrap gap-2">{here.map((b) => <span key={b.x.id} className="text-xs rounded-lg bg-ink-900 border border-ink-600 px-2.5 py-1.5"><b className="text-white">{b.f.name.split(' ')[0]}</b> <span className="text-slate-400">{b.x.tempC} °C · {b.conv.skid.toLowerCase()}{b.booster ? ` (+${Math.round(b.lift)} K)` : ''}</span> <span className="text-cool-200 tabular">−{fmt(b.kw)} kW</span>{b.chiller && <LuSnowflake className="inline text-cyan-300 ml-1" />}</span>)}</div> : <span className="text-xs text-slate-500">No buyer at this level</span>}
                    {lv.lo === 0 && res.all.some((i) => i.cw) && <div className="text-xs text-violet-200 mt-1.5">Cooling water heat-pumped into this level (COP ≈ {(res.all.find((i) => i.cw) as { cop?: number })?.cop?.toFixed(1)})</div>}
                  </div></div>); })}
              {res.excluded.length > 0 && <Notice tone="red">Not served from the loop: {res.excluded.map((b) => `${b.f.name} (${b.x.tempC} °C needs a ${Math.round(b.lift)} K lift > ${d.maxLiftK} K)`).join(', ')} — keeps its own heater.</Notice>}
              <div className="text-center text-xs text-slate-400">Loop returns at <b className="text-white">{res.returnC} °C</b>{cascade ? ' — the cascade widens ΔT so the same pipe carries more heat' : ''}</div>
            </div>
          </Card>
          <div className="space-y-4 min-w-0">
            <Card title="Separate pipes vs one shared trunk" action={<DataTag kind="estimated" />}>
              <table className="w-full text-sm"><thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-1.5" /><th>Separate</th><th>Shared trunk</th></tr></thead><tbody>
                <tr className="border-t border-ink-700/60"><td className="py-1.5 text-slate-400">Pipe capex</td><td className="tabular">{inr(res.sepCost)}</td><td className="tabular text-white">{inr(res.trunkCost)}</td></tr>
                <tr className="border-t border-ink-700/60"><td className="py-1.5 text-slate-400">Cost per MW·km</td><td className="tabular">{inr(res.sepCost / Math.max(0.01, res.sepMWkm))}</td><td className="tabular text-white">{inr(res.trunkCost / Math.max(0.01, res.trunkMWkm))}</td></tr>
                <tr className="border-t border-ink-700/60"><td className="py-1.5 text-slate-400">Loss at min. load</td><td className="tabular">{(res.sep.reduce((a, x) => a + x.lossPct, 0) / res.sep.length).toFixed(1)} % avg</td><td className="tabular text-white">{res.lossPct.toFixed(1)} %</td></tr>
              </tbody></table>
              <p className="text-[11px] text-slate-500 mt-2">Capacity grows with diameter², cost roughly with diameter — and loss % falls on the bigger pipe.</p>
            </Card>
            <Card title="Pipe economics (guide table)">
              <table className="w-full text-xs"><thead><tr className="text-left text-[10px] uppercase tracking-wide text-slate-500"><th className="py-1">Pipe</th><th>Capacity 130/70</th><th>Cost/km</th><th>Per MW·km</th></tr></thead><tbody>
                {[125, 200, 300].map((x) => { const cap = pipeCapacityMW(x, 60, d), c = pipeCostPerKm(x, d); return <tr key={x} className="border-t border-ink-700/60"><td className="py-1.5 text-white">DN{x}</td><td className="tabular">~{cap.toFixed(1)} MW</td><td className="tabular">{inr(c)}</td><td className="tabular">{inr(c / cap)}</td></tr>; })}
              </tbody></table>
            </Card>
            <Card title="Cluster economics" action={<DataTag kind="estimated" />}>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-xs text-slate-500">Trunk + skids</dt><dd className="text-white tabular">{inr(res.trunkCost)} + {inr(res.skids)}</dd></div>
                <div><dt className="text-xs text-slate-500">Heat delivered</dt><dd className="text-white tabular">{fmt(res.deliveredMWh)} MWh/yr</dd></div>
                <div><dt className="text-xs text-slate-500">Avg. avoided cost</dt><dd className="text-white tabular">₹{fmt(res.avoided)}/MWh</dd></div>
                <div><dt className="text-xs text-slate-500">LCOH</dt><dd className="text-white tabular">₹{fmt(res.lcoh)}/MWh</dd></div>
                <div><dt className="text-xs text-slate-500">Cash flow</dt><dd className="text-white tabular">{inr(res.cf)}/yr</dd></div>
                <div><dt className="text-xs text-slate-500">Payback</dt><dd className="text-white tabular">{isFinite(res.payback) ? `${res.payback.toFixed(1)} yr` : '—'}</dd></div>
              </dl>
            </Card>
          </div>
        </div>

        <Card title="Cluster checks" subtitle="The remaining limits, checked for this selection" className="mb-4" action={<DataTag kind="estimated" />}>
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3 text-sm">
            <div className="rounded-lg border border-ink-600/70 p-3"><div className="text-xs text-slate-500">Heat density</div><div className={`tabular font-medium ${res.density >= d.heatDensityMin ? 'text-emerald-300' : 'text-red-300'}`}>{res.density.toFixed(2)} MW/km</div><div className="text-[11px] text-slate-500 mt-1">Build only at ≥ {d.heatDensityMin} MW/km. {res.density >= d.heatDensityMin ? 'Dense enough for a trunk.' : 'Too sparse — start with one anchor supplier and buyer, or use on-site use / ORC.'}</div></div>
            <div className="rounded-lg border border-ink-600/70 p-3"><div className="text-xs text-slate-500">Shared hours</div><div className="text-white tabular">{fmt(res.sharedNo)} → {fmt(res.sharedStore)} → {fmt(res.sharedTou)} h/yr</div><div className="text-[11px] text-slate-500 mt-1">Without storage → with {storeH} h storage → plus time-of-use prices that move flexible demand onto supply hours (suppliers {res.hs} h/day, buyers up to {res.hb} h/day).</div></div>
            <div className="rounded-lg border border-ink-600/70 p-3"><div className="text-xs text-slate-500">Supplier process cooling</div><div className={res.dumpCooler.length ? 'text-amber-200' : 'text-emerald-300'}>{res.dumpCooler.length ? `Dump cooler needed at ${res.dumpCooler.join(', ')}` : 'Return cold enough for every supplier'}</div><div className="text-[11px] text-slate-500 mt-1">Loop returns at {res.returnC} °C; each supplier keeps its cooling tower, which takes over automatically if buyers drop off.</div></div>
            <div className="rounded-lg border border-ink-600/70 p-3"><div className="text-xs text-slate-500">Route per buyer</div><ul className="text-[12px] space-y-0.5">{res.buyers.map((b) => <li key={b.x.id} className="text-slate-300">{b.f.name.split(' ')[0]}: <span className="text-white">{b.booster ? `loop + booster (+${Math.round(b.lift)} K)` : b.chiller ? 'loop + absorption chiller' : 'loop direct'}</span></li>)}{res.excluded.map((b) => <li key={b.x.id} className="text-red-300">{b.f.name.split(' ')[0]}: keeps own heater (no steam / oil supplier in range for a dedicated line)</li>)}</ul></div>
          </div>
        </Card>

        <div className="grid xl:grid-cols-3 gap-4">
          <Card title="Who pays for the trunk" subtitle="Share = trunk capex × (MWᵢ × kmᵢ) ÷ Σ(MW × km)">
            <ul className="space-y-1.5 text-sm">{res.shares.map((x) => <li key={x.b.x.id} className="flex justify-between gap-3"><span className="text-slate-300 truncate">{x.b.f.name}</span><span className="text-white tabular shrink-0">{inr(res.trunkCost * x.mwkm / Math.max(0.001, res.totMwkm))} <span className="text-slate-500">({Math.round(100 * x.mwkm / Math.max(0.001, res.totMwkm))} %)</span></span></li>)}</ul>
            <p className="text-[11px] text-slate-500 mt-2">Each member also pays its own skid. A cluster company or ESCO can own the trunk so no single factory carries it.</p>
          </Card>
          <Card title="Converter library" subtitle="Each medium maps to a standard skid">
            <ul className="space-y-1.5 text-xs">{CONVERTERS.map((c) => <li key={c.skid + c.from} className="flex justify-between gap-2"><span className="text-slate-300"><Badge tone={c.where === 'Buyer' ? 'cool' : 'heat'}>{c.where === 'Buyer' ? 'Buyer' : 'Supplier'}</Badge> {c.from} → <span className="text-white">{c.skid}</span></span><span className="text-slate-500 tabular shrink-0">₹{c.costPerKW.toLocaleString('en-IN')}/kW</span></li>)}</ul>
          </Card>
          <Card title="Storage & cooling">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-400">Tank for {res.storeMWh.toFixed(1)} MWh at ΔT {res.dT} K</dt><dd className="text-white tabular">{fmt(tankM3(res.storeMWh, res.dT, d))} m³</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Guide check: 10 MWh at 60 K</dt><dd className="text-white tabular">{fmt(tankM3(10, 60, d))} m³</dd></div>
              {res.cooling.length ? res.cooling.map((c) => <div key={c.b.x.id} className="flex justify-between"><dt className="text-slate-400">{c.b.f.name.split(' ')[0]} absorption chiller (COP 0.7)</dt><dd className="text-cyan-200 tabular">{fmt(c.coolKW)} kW cooling</dd></div>) : <div className="text-xs text-slate-500">Add a cooling buyer (e.g. the hospital) to size an absorption chiller.</div>}
            </dl>
            <p className="text-[11px] text-slate-500 mt-2">Single-effect hot-water chillers run from about 70 °C; year-round cooling keeps utilisation high.</p>
          </Card>
        </div>
      </>}
    </>
  );
}

export default function Network() {
  const [tab, setTab] = useState<'reference' | 'demo'>('reference');
  return (
    <>
      <PageHeader eyebrow="Network mode" title="Shared Network Design" subtitle="Never move the difficult media: every source is converted at its own fence into pressurised hot water, one trunk carries it, and skids at each buyer turn it back into hot water, steam or cooling." />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'reference', label: 'Reference cluster — 4 media, 4 levels' }, { id: 'demo', label: 'Your cluster (demo map)' }]} /></div>
      {tab === 'reference' ? <ReferenceCluster /> : <DemoCluster />}
    </>
  );
}

const MEDIA: { key: string; name: string; hard: string; conv: string; cost: string; back: string }[] = [
  { key: 'steam', name: 'Steam', hard: 'Condenses as it cools, needs traps and a condensate return, loses pressure; above 3.5 kg/cm² it is a regulated steam-pipe under the Boilers Act, 2025.', conv: 'Steam-to-water condenser — condensate stays in the supplier’s own boiler-feed system.', cost: '≈ 10 K: 6 bar g steam (≈ 165 °C) heats loop water to ≈ 155 °C; higher pressure reaches the 170–180 °C trunk.', back: 'Unfired steam generator at the buyer makes 3–4 bar g steam from ≈ 175 °C loop water.' },
  { key: 'thermal_oil', name: 'Thermal oil', hard: 'Flammable, thick (more pumping), costly to fill; a leak is a fire. Limited to ≈ 1 km.', conv: 'Oil-to-water exchanger — the oil keeps circulating in its own short loop.', cost: 'Oil at 250–285 °C hands heat to water capped at ≈ 180 °C; the grade above stays usable inside the supplier’s plant.', back: 'Loop water at higher pressure than the oil side; leak detection on the loop.' },
  { key: 'flue_gas', name: 'Flue & hazardous gas', hard: 'Huge volume for little heat, corrosive below the acid dew point; toxic or flammable gas cannot cross a fence.', conv: 'Gas-to-water economiser at the stack or duct.', cost: '≈ 25 K approach; heat below dew point + 20 K only with an acid-resistant exchanger.', back: 'Clean loop at higher pressure than the gas side, gas detector at the exchanger, automatic trip.' },
  { key: 'cooling_water', name: 'Warm cooling water', hard: '25–45 °C is too cool to be worth piping on its own.', conv: 'Heat pump lifting it to ≈ 55 °C into the loop’s lowest level.', cost: 'Electricity: 35 → 55 °C gives a real COP ≈ 8, so 1.5 MW of heat needs ≈ 0.18 MW.', back: 'Feeds the lowest level (hot water, space heat, greenhouses).' },
  { key: 'hot_water', name: 'Hot water', hard: 'Already the carrier.', conv: 'Water-to-water exchanger keeps each plant’s water separate from the shared loop.', cost: '≈ 5–10 K.', back: 'Protects both sides from contamination and pressure differences.' },
];

function ReferenceCluster() {
  const { state } = useApp();
  const d = useMemo(() => withOverrides(state.engOverrides), [state.engOverrides]);
  const c = useMemo(() => clusterModel(REFERENCE_CLUSTER, d), [d]);
  const [ret, setRet] = useState(40);
  const [eNeed, setENeed] = useState(8);
  const [eKm, setEKm] = useState(1.5);
  const ab = useMemo(() => optionAvsB({ buyerMW: 1.5, needBarG: eNeed, supplierBarG: 10, km: eKm, trunkShareINR: 2.5e7, hours: REFERENCE_CLUSTER.hours, avoidedPerMWh: 2000 }, d), [d, eNeed, eKm]);
  const target = c.levels[c.levels.length - 1].outC;
  const adj = (target - ret) * d.returnIncentivePctPerK;
  const L = c.ledger;
  return (
    <>
      <Notice tone="violet" className="mb-4">The <i>Medium Handling &amp; Shared Pipeline Network</i> scenario, computed live with the guide’s formulas (an automated test checks it against the doc). Four suppliers with four different media feed one {REFERENCE_CLUSTER.trunkKm} km trunk; four buyer levels use the same water one after another. Fictional companies; every value is an editable default.</Notice>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
        <Stat icon={<LuFlame />} label="Heat reaching buyers" value={L.pct.toFixed(1)} unit="%" hint={`${L.delivered.toFixed(2)} of ${L.captured.toFixed(1)} MW captured`} />
        <Stat icon={<LuNetwork />} accent="cool" label="One trunk" value={`DN${c.dn}`} hint={`${c.hotIn.toFixed(1)} MW at ${c.top}/${c.bottom} °C · ΔT ${c.dT} K · ${c.v.toFixed(2)} m/s`} />
        <Stat icon={<LuWaves />} accent="violet" label="Trunk loss" value={(c.trunkLoss * 1000).toFixed(0)} unit="kW" hint={`${((c.trunkLoss / c.ledger.captured) * 100).toFixed(1)} % of captured · Δp ${c.pump.dpBar.toFixed(1)} bar · pumping ${c.pump.kw.toFixed(0)} kW`} />
        <Stat icon={<LuFactory />} accent="green" label="Separate pipelines instead" value={c.beforePct.toFixed(0)} unit="%" hint={`${c.beforeMW.toFixed(1)} MW, ${c.beforeSuppliers} of ${c.sup.length} suppliers used`} />
        <Stat icon={<LuSnowflake />} accent="cool" label="Heat per kWh electricity" value={c.leverage.toFixed(0)} unit="kWh" hint={`heat pump ${(c.elec - c.pump.kw / 1000).toFixed(2)} MW + pumping ${(c.pump.kw / 1000).toFixed(3)} MW`} />
      </div>

      <Card title="How each medium is handled" subtitle="A converter skid at the supplier’s fence; an exchanger loses ≈ 1.5 % of energy but gives up 5–25 K of temperature" className="mb-4">
        <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-3">{MEDIA.map((m) => (
          <div key={m.key} className="rounded-xl border border-ink-600/70 p-3 text-xs space-y-1.5">
            <div className="text-white font-medium text-sm">{m.name}</div>
            <div><span className="text-slate-500">Why it is hard: </span><span className="text-slate-300">{m.hard}</span></div>
            <div><span className="text-slate-500">At the fence: </span><span className="text-slate-300">{m.conv}</span></div>
            <div><span className="text-slate-500">Cost: </span><span className="text-amber-100">{m.cost}</span></div>
            <div><span className="text-slate-500">Design rule: </span><span className="text-slate-300">{m.back}</span></div>
          </div>))}</div>
      </Card>

      <div className="grid xl:grid-cols-2 gap-4 mb-4">
        <Card title="Suppliers — what enters the loop" className="min-w-0">
          <div className="overflow-x-auto -mx-1"><table className="w-full text-sm min-w-[520px]"><thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-1.5 px-1">Supplier</th><th className="px-1">Medium</th><th className="px-1">Converter</th><th className="px-1">Joins</th><th className="px-1 text-right">Into loop</th></tr></thead>
            <tbody>{c.sup.map((s) => (
              <tr key={s.id} className="border-t border-ink-700/60 align-top"><td className="py-1.5 px-1 text-white">{s.name}</td><td className="px-1 text-slate-300">{s.medium.replace('_', ' ')}, {s.medium === 'steam' ? `${s.pressureBarG} bar g (${Math.round(s.source)} °C)` : `${s.tempC} °C`}</td>
                <td className="px-1 text-slate-300">{s.conv}{s.cop ? ` (COP ≈ ${s.cop.toFixed(1)}, ${s.elecMW.toFixed(2)} MW el.)` : ''}{s.keptInPlant && <div className="text-[11px] text-amber-200">{s.keptInPlant}</div>}</td>
                <td className="px-1 text-slate-300">{s.joins} · ≤ {Math.round(s.reach)} °C</td><td className="px-1 text-right tabular text-white">{s.intoLoopMW.toFixed(2)} MW</td></tr>))}</tbody></table></div>
          <p className="text-[11px] text-slate-500 mt-2">Hot sources lose {d.skidLossPct} % through their skids; the trunk carries {c.hotIn.toFixed(1)} MW at {c.flow.toFixed(1)} kg/s in DN{c.dn} (ID {c.idMM.toFixed(0)} mm).</p>
        </Card>
        <Card title="The cascade — what each level receives" className="min-w-0">
          <div className="overflow-x-auto -mx-1"><table className="w-full text-sm min-w-[480px]"><thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-1.5 px-1">Level</th><th className="px-1">Water in → out</th><th className="px-1">Heat</th><th className="px-1">Buyer · use</th></tr></thead>
            <tbody>{c.levels.map((l, k) => (
              <tr key={k} className="border-t border-ink-700/60 align-top"><td className="py-1.5 px-1 text-white">{k + 1}</td><td className="px-1 tabular">{l.inC} → {l.outC} °C</td><td className="px-1 tabular text-white">{l.mw.toFixed(1)} MW{l.cwMW ? <div className="text-[11px] text-violet-200">incl. {l.cwMW} MW heat pump</div> : null}</td><td className="px-1 text-slate-300">{l.buyer}<div className="text-[11px] text-slate-500">{l.use}</div></td></tr>))}
              <tr className="border-t border-ink-700/60"><td className="py-1.5 px-1 text-slate-400">Return</td><td className="px-1 tabular">{c.bottom} °C back to the suppliers</td><td colSpan={2} className="px-1 text-slate-500 text-xs">Reheated at the supplier fences</td></tr></tbody></table></div>
          <p className="text-xs text-slate-300 mt-3 leading-relaxed"><b className="text-white">One kilogram of water’s journey:</b> heated to {c.top} °C at A, B or C; travels the trunk losing about 1 °C; makes steam at the pharma plant and leaves at {c.levels[0].outC} °C; dries cloth and leaves at {c.levels[1].outC} °C; cleans and chills at the food park and leaves at {c.levels[2].outC} °C; heats the hospital and greenhouse and leaves at {c.bottom} °C — four jobs per lap.</p>
        </Card>
      </div>

      <div className="grid xl:grid-cols-2 gap-4 mb-4">
        <Card title="Energy ledger — where every kilowatt goes" action={<DataTag kind="estimated" />}>
          <table className="w-full text-sm"><tbody>
            {[['Heat captured at the four supplier skids', L.captured, 100], [`Lost through supplier exchanger casings (${d.skidLossPct} %)`, -L.supSkidLoss, -(L.supSkidLoss / L.captured) * 100], [`Lost from the ${REFERENCE_CLUSTER.trunkKm} km DN${c.dn} trunk (supply + return)`, -L.trunkLoss, -(L.trunkLoss / L.captured) * 100], [`Lost through buyer skids (${d.skidLossPct} %)`, -L.buyerSkidLoss, -(L.buyerSkidLoss / L.captured) * 100], ['Delivered to buyers', L.delivered, L.pct]].map(([k, mw, p], i) => (
              <tr key={k as string} className={`border-t border-ink-700/60 ${i === 4 ? 'font-medium' : ''}`}><td className="py-1.5 text-slate-300">{k}</td><td className="text-right tabular text-white">{(mw as number).toFixed(2)} MW</td><td className="text-right tabular text-slate-400 pl-3">{(p as number).toFixed(1)} %</td></tr>))}
          </tbody></table>
          <ul className="mt-3 text-xs text-slate-400 space-y-0.5"><li>• Losses can’t be zero — heat flows from hot to cold — but one trunk has far less surface per MW, the {c.bottom} °C return barely loses anything, steam / oil / gas never leave their plants, and surplus is stored, not vented.</li><li>• Converting at the fence costs temperature, not much energy; the cascade turns that into an advantage because each level uses only the band it needs.</li></ul>
        </Card>
        <Card title="Before vs after for the same cluster">
          <table className="w-full text-sm"><thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-1.5" /><th>Separate pipelines</th><th>Shared loop</th></tr></thead><tbody>
            {[['Heat delivered', `${c.beforeMW.toFixed(1)} MW (${c.beforePct.toFixed(0)} %)`, `${L.delivered.toFixed(1)} MW (${L.pct.toFixed(1)} %)`], ['Suppliers whose heat is used', `${c.beforeSuppliers} of ${c.sup.length}`, `${c.sup.length} of ${c.sup.length}`], ['Buyers served', '2', `${c.levels.length} levels`],
              ['Pipelines between sites', 'Hot-water pair line + steam line + condensate return', `One DN${c.dn} trunk + short branches`], ['Approvals between sites', 'Boilers Act steam-pipe approval', 'None for steam or gas'], ['Uses of each kg of water per lap', 'Once', `${c.levels.length} times`]].map(([a, b, x]) => (
              <tr key={a} className="border-t border-ink-700/60 align-top"><td className="py-1.5 text-slate-400 pr-2">{a}</td><td className="text-slate-300 pr-2">{b}</td><td className="text-white">{x}</td></tr>))}
          </tbody></table>
          <ul className="mt-2 text-[11px] text-slate-500">{c.before.map((b) => <li key={b.s.id}>{b.s.id}: {b.mw ? `${b.mw.toFixed(2)} MW via ${b.why}` : `0 MW — ${b.why}`}</li>)}</ul>
        </Card>
      </div>

      <div className="grid xl:grid-cols-2 gap-4 mb-4">
        <Card title="Exception rule — shared loop (A) vs dedicated steam line (B)" subtitle="For a buyer the loop can’t serve directly; solution order: in-plant use → booster → dedicated line">
          <div className="grid grid-cols-2 gap-4 mb-3">
            <label className="block"><div className="flex justify-between text-xs"><span className="text-slate-300">Buyer E needs steam at</span><span className="text-white tabular">{eNeed} bar g ({Math.round(ab.needC)} °C)</span></div><input type="range" min={2} max={12} step={0.5} value={eNeed} onChange={(e) => setENeed(Number(e.target.value))} className="w-full accent-amber-500" aria-label="Steam pressure needed" /></label>
            <label className="block"><div className="flex justify-between text-xs"><span className="text-slate-300">Distance from B (10 bar g steam)</span><span className="text-white tabular">{eKm} km</span></div><input type="range" min={0.5} max={8} step={0.5} value={eKm} onChange={(e) => setEKm(Number(e.target.value))} className="w-full accent-amber-500" aria-label="Distance from steam supplier" /></label>
          </div>
          <ol className="space-y-1.5 text-xs">{ab.steps.map((st) => <li key={st.step} className="flex gap-2"><span className={st.ok ? 'text-emerald-400' : 'text-red-400'}>{st.ok ? '✓' : '✗'}</span><span><b className="text-white">{st.step}</b> — <span className="text-slate-400">{st.detail}</span></span></li>)}</ol>
          <div className="grid grid-cols-2 gap-3 mt-3 text-sm">
            <div className={`rounded-lg border p-3 ${ab.pick === 'A' ? 'border-emerald-500/50' : 'border-ink-600/70'}`}><div className="text-xs text-slate-500">A · shared loop{ab.loopCan ? '' : ' + MVR booster'}</div><div className="text-white tabular">₹{Math.round(ab.A.lcoh)}/MWh</div><div className="text-[11px] text-slate-500">capex {inr(ab.A.capex)}</div></div>
            <div className={`rounded-lg border p-3 ${ab.pick === 'B' ? 'border-emerald-500/50' : 'border-ink-600/70'}`}><div className="text-xs text-slate-500">B · dedicated steam line</div><div className={ab.B.ok ? 'text-white tabular' : 'text-red-300'}>{ab.B.ok ? `₹${Math.round(ab.B.lcoh)}/MWh` : 'fails its gates'}</div><div className="text-[11px] text-slate-500">capex {inr(ab.B.capex)}</div></div>
          </div>
          <p className="text-xs text-cool-200 mt-2">Chosen: Option {ab.pick}. {ab.reason}</p>
        </Card>
        <Card title="Billing: reward cold returns" subtitle="Each branch has a target return temperature; colder returns keep the ΔT wide">
          <label className="block"><div className="flex justify-between text-xs"><span className="text-slate-300">Hospital / greenhouse level returns at</span><span className="text-white tabular">{ret} °C (target {target} °C)</span></div><input type="range" min={30} max={60} value={ret} onChange={(e) => setRet(Number(e.target.value))} className="w-full accent-amber-500" aria-label="Actual return temperature" /></label>
          <div className={`mt-3 rounded-lg p-3 text-sm ${adj >= 0 ? 'bg-emerald-500/[.07] text-emerald-100' : 'bg-red-500/[.07] text-red-100'}`}>{adj === 0 ? 'On target — standard heat price.' : adj > 0 ? `Bonus: heat price −${adj.toFixed(0)} % for returning ${target - ret} K colder than target.` : `Charge: heat price +${(-adj).toFixed(0)} % for returning ${ret - target} K warmer — it shrinks ΔT for everyone.`}</div>
          <dl className="grid grid-cols-2 gap-3 text-sm mt-3">
            <div><dt className="text-xs text-slate-500">Loop pressure needed</dt><dd className="text-white tabular">≥ {c.pressureAtTop.toFixed(1)} bar a at {c.top} °C ({c.pressureBarA.toFixed(1)} bar a at the {d.loopCeilingC} °C ceiling)</dd></div>
            <div><dt className="text-xs text-slate-500">Storage</dt><dd className="text-white tabular">{fmt(c.tankM3)} m³ per {REFERENCE_CLUSTER.storageMWh} MWh at ΔT 60 K · {fmt(c.tankM3AtDT)} m³ at ΔT {c.dT} K</dd></div>
            <div><dt className="text-xs text-slate-500">Heat density</dt><dd className={c.densityOk ? 'text-emerald-300 tabular' : 'text-red-300 tabular'}>{c.heatDensity.toFixed(1)} MW/km (≥ {d.heatDensityMin})</dd></div>
            <div><dt className="text-xs text-slate-500">Design velocity</dt><dd className="text-white tabular">{c.v.toFixed(2)} m/s (1–2 m/s band)</dd></div>
          </dl>
        </Card>
      </div>

      <Card title="Remaining limits and how the prototype handles them" subtitle="Fix at the source first, then shared tools (storage, boosters, controls), a dedicated pipe only as the last resort" className="mb-4">
        <div className="overflow-x-auto -mx-1"><table className="w-full text-sm min-w-[640px]"><thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-1.5 px-1">Limit</th><th className="px-1">Solution</th><th className="px-1">Where it is checked</th></tr></thead><tbody>
          {[['Loop ceiling ≈ 180 °C', 'In-plant use of top-grade heat → buyer booster (MVR / top-up heater) → short dedicated line if cheaper', 'Exception rule above (Option A vs B)'],
            ['Cascade not a perfect series', 'Target return per branch, control valves, variable-speed pumps; cold-return bonus / warm-return charge', 'Billing card above'],
            ['Cluster too sparse', `Build only above ${d.heatDensityMin} MW/km; start with one anchor supplier and buyer; ORC or on-site use for isolated users`, 'Heat density here and on “Your cluster”'],
            ['Mismatched shifts', 'Hot-water storage; more suppliers; time-of-use heat prices; buyer’s boiler stays as back-up', 'Shared hours with / without storage on “Your cluster”'],
            ['Supplier’s process cooling', 'Contract maximum return temperature; supplier keeps its cooling tower or a dump cooler', 'Dump-cooler flag (adds capex) in Engineering Feasibility and “Your cluster”'],
            ['Exchanger fouling', 'Wide-gap plates, finned tubes with soot blowers, 10–20 % extra surface, scheduled cleaning', 'Approach-temperature alert on Heat Availability; Maintenance Tracker'],
            ['Placeholder numbers', 'First pilot on vendor quotes; recalibrate from the first heat meters', 'Profile & Settings → Engineering defaults; sliders'],
            ['Losses can’t reach zero', 'One trunk, cold return, hot media kept in plant, good insulation, storage instead of dumping', 'Live loss % per link vs the medium’s band (Heat Availability)']].map(([a, b, x]) => (
            <tr key={a} className="border-t border-ink-700/60 align-top"><td className="py-1.5 px-1 text-white">{a}</td><td className="px-1 text-slate-300">{b}</td><td className="px-1 text-cool-200 text-xs">{x}</td></tr>))}
        </tbody></table></div>
      </Card>

      <Card title="Shared loop design rules" subtitle="Only one medium travels, so the whole network runs on one short rule set">
        <div className="overflow-x-auto -mx-1"><table className="w-full text-sm min-w-[620px]"><tbody>
          {[['Supply temperature', `${d.loopCeilingC - 10}–${d.loopCeilingC} °C on a full four-level cluster; down to 60–70 °C when no buyer needs steam`], ['Return temperature', `About ${c.bottom} °C after the cascade — widest ΔT, smallest pipe, least pumping`], ['Pressure', `Saturation pressure at supply temperature + ${d.loopPressureMarginBar} bar (stops flashing)`], ['Pipe', 'Pre-insulated steel, pressure-rated; twin pipe where sizes allow'], ['Velocity', '1–2 m/s design'], ['Thermal expansion', 'Expansion bends or pre-stressing on steel runs'], ['Water quality', 'Softened, de-aerated, dosed loop water'], ['Leak detection', 'Alarm wires in the insulation, make-up water monitoring, pressure transmitters at each isolation section'], ['Pressure barrier', 'Loop water at higher pressure than any hazardous or oil side of an exchanger'], ['Metering', 'Heat meter (flow + supply/return pair) at every connection'], ['Routing', 'Industrial-estate roads and utility corridors; trunk sized slightly above current load'], ['Storage', 'Hot-water tank V = E ÷ (ρ · c_p · ΔT) bridges shift mismatches']].map(([a, b]) => (
            <tr key={a} className="border-t border-ink-700/60"><td className="py-1.5 pr-3 text-white whitespace-nowrap">{a}</td><td className="text-slate-300">{b}</td></tr>))}
        </tbody></table></div>
      </Card>
    </>
  );
}
