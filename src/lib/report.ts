// Preliminary feasibility report: one data structure rendered on screen and as a PDF.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { MatchResult } from './matching';
import { verdictLabel } from './matching';
import { ASSUMPTIONS, REQUIRED_WORK, computeFeasibility, inputsFromMatch, type FeasibilityInputsExt } from './feasibility';
import { FUELS, fmt, inr } from './util';
import { heatGrade, gradeLabel } from './heatgrade';
import { reliabilityScore } from './reliability';
import { planRoutes } from './infrastructure';
import { shutdownStats, outageImpact, riskLabel } from './shutdowns';
import { continuityRisk, levelLabel } from './continuity';
import { evaluateMatch } from './engLink';
import type { AppState } from '../types';
import type { Outage } from '../types';

export interface ReportSection { title: string; rows?: [string, string][]; bullets?: string[] }
export interface ReportData { title: string; subtitle: string; generated: string; ref: string; score: string; sections: ReportSection[] }

export function buildReport(m: MatchResult, inputs?: FeasibilityInputsExt, outages?: Outage[], state?: AppState): ReportData {
  const i = inputs ?? inputsFromMatch(m);
  const f = computeFeasibility(i);
  const s = m.source, d = m.demand;
  const g = heatGrade(s, d, m.distanceKm);
  const rel = reliabilityScore(s, m.supplier, d, Date.now(), outages);
  const sd = outages ? shutdownStats(outages, s.id) : null;
  const eng = state && m.verdict !== 'incomplete' ? evaluateMatch(m, state).result : null;
  const cr = state && m.verdict !== 'rejected' && m.verdict !== 'incomplete' ? continuityRisk(m, state) : null;
  const routes = m.verdict === 'rejected' || m.verdict === 'incomplete' ? [] : planRoutes(m);
  const best = routes.filter((r) => r.viable).sort((a, b) => a.capexTotal - b.capexTotal)[0] ?? routes[0];
  const now = new Date();
  return {
    title: 'Preliminary Heat-Exchange Feasibility Report',
    subtitle: `${m.supplier.name} → ${m.consumer.name}`,
    generated: now.toLocaleString('en-IN'),
    ref: `HB-PFR-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    score: m.verdict === 'rejected' || m.verdict === 'incomplete' ? verdictLabel[m.verdict] : `${m.score}/100 · ${verdictLabel[m.verdict]}`,
    sections: [
      { title: 'Status of this document', bullets: [
        'PRELIMINARY ESTIMATE — not an engineering-certified feasibility study.',
        'All facilities, people and figures in this demo are fictional. Compatibility scores are simulated demo results from the HEATBRIDGE screening heuristic.',
      ] },
      { title: '1. Supplier information', rows: [
        ['Facility', `${m.supplier.name} (${m.supplier.industry})`], ['Verification', m.supplier.verification],
        ['Heat stream', `${s.label} — ${s.type}`], ['Carrier', s.medium], ['Existing recovery', s.existingRecovery || '—'],
        ['Already reused', s.reuse], ['Contaminants / restrictions', `${s.contaminant}${s.safetyNotes ? ' — ' + s.safetyNotes : ''}`],
        ['Contact', `${m.supplier.contactName} · ${m.supplier.contactEmail}`],
      ] },
      { title: '2. Consumer information', rows: [
        ['Facility', `${m.consumer.name} (${m.consumer.industry})`], ['Verification', m.consumer.verification],
        ['Process', d.process], ['Current heating', `${d.currentMethod} (${FUELS[d.fuel].label})`],
        ['Current energy spend', d.annualSpendINR ? inr(d.annualSpendINR) + ' / yr' : 'Not provided'],
        ['Consistency required', d.consistency], ['Contact', `${m.consumer.contactName} · ${m.consumer.contactEmail}`],
      ] },
      { title: '3. Location and distance', rows: [
        ['Straight-line distance', `${m.distanceKm.toFixed(1)} km`], ['Assumed pipe route', `${i.pipelineKm} km`],
        ['Supplier location', m.supplier.address], ['Consumer location', m.consumer.address],
      ] },
      { title: '4. Compatibility', rows: [
        ['Screening result', m.verdict === 'rejected' || m.verdict === 'incomplete' ? verdictLabel[m.verdict] : `${m.score}/100 (${verdictLabel[m.verdict]})`],
        ['Source temperature', `${fmt(s.tempC)} °C`], ['Required temperature', `${fmt(d.tempC)} °C`],
        ['Est. delivered temperature', m.deliveredTempC != null ? `${Math.round(m.deliveredTempC)} °C` : '—'],
        ['Available power (source)', `${fmt(s.powerKW)} kW`], ['Required power (consumer)', `${fmt(d.powerKW)} kW`],
        ['Est. deliverable power', m.deliveredPowerKW != null ? `${fmt(m.deliveredPowerKW)} kW (${Math.round((m.coverage ?? 0) * 100)} % of demand)` : '—'],
        ['Schedule overlap', m.scheduleOverlap != null ? `${Math.round(m.scheduleOverlap * 100)} %` : '—'],
        ...m.factors.map((x) => [`Factor · ${x.label}`, `${x.score.toFixed(1)} / ${x.max} — ${x.note}`] as [string, string]),
      ] },
      ...(m.rejections.length ? [{ title: 'Rejection reasons', bullets: m.rejections }] : []),
      { title: '4a. Heat-grade compatibility', rows: [
        ['Verdict', g.headline], ['Source grade', g.sourceGrade ? gradeLabel[g.sourceGrade] : '—'], ['Required grade', g.demandGrade ? gradeLabel[g.demandGrade] : '—'],
        ['Recommended transfer', g.carrier], ['Usable temperature window', g.usableWindowK != null ? `${Math.round(g.usableWindowK)} K` : '—'],
      ] as [string, string][] },
      { title: '4b. Supplier reliability (simulated telemetry)', rows: [
        ['Reliability score', rel.score != null ? `${rel.score}/100 (${rel.grade} — ${rel.label})` : 'Insufficient data'],
        ['Available when buyer needs heat', rel.whenNeededPct != null ? `${rel.whenNeededPct.toFixed(0)} % of demand hours` : '—'],
        ...rel.factors.map((x) => [x.label, `${x.score.toFixed(1)}/${x.max} — ${x.note}`] as [string, string]),
      ] },
      ...(sd && sd.hasLog ? (() => { const imp = outageImpact(sd, s, d, f.usefulKW); return [{ title: '4b-ii. Unplanned shutdown risk (simulated history)', rows: [
        ['Unplanned shutdowns (12 months)', `${sd.perYear} — ${riskLabel[sd.risk]}, trend ${sd.trend}`],
        ['Average / longest outage', `${sd.avgHours != null ? Math.round(sd.avgHours) : '—'} h / ${sd.longestHours} h`],
        ['Mean time between shutdowns', sd.mtbfDays != null ? `${Math.round(sd.mtbfDays)} days` : '—'],
        ['Chance of a shutdown in the next 30 days', `${Math.round(sd.pNext30 * 100)} %`],
        ['Heat the buyer must back up per year', `${fmt(imp.heatLostMWh)} MWh (≈ ${inr(imp.backupCostINR)} of own fuel)`],
        ['Suggested compensation clause', `${inr(imp.penaltyPerHourINR)} per unplanned hour`],
      ] as [string, string][] }]; })() : []),
      ...(cr ? [{ title: '4b-iii. Supply continuity risk (screening)', rows: [
        ['Risk today', `${levelLabel[cr.level]} — likelihood ${Math.round(cr.likelihood * 100)}/100, impact ${Math.round(cr.impact * 100)}/100`],
        ['Expected heat availability', `${cr.expectedAvailPct.toFixed(1)} % of the buyer’s operating hours`],
        ['Hours the buyer self-supplies', `${fmt(cr.selfSupplyHours)} h per year`],
        ['Alternative suppliers', cr.alternatives.length ? cr.alternatives.slice(0, 2).map((a) => `${a.supplier.name} (${a.score}/100)`).join(', ') : 'None — single source'],
        ['Risk with continuity plan', `${levelLabel[cr.after.level]} (${cr.after.expectedAvailPct.toFixed(1)} % availability)`],
        ...cr.mitigations.filter((x) => x.applies).map((x) => [x.title, x.detail] as [string, string]),
      ] as [string, string][] }] : []),
      ...(eng ? [{ title: '4d. Engineering screen, efficiency and profit (team implementation guide)', rows: [
        ['Engineering verdict', eng.score ? `${eng.score.total}/100 ${eng.score.band} — ${eng.econ.verdict}` : `${eng.verdict === 'incomplete' ? 'Incomplete data' : 'Rejected'}: ${eng.rejectReason}`],
        ...(eng.score ? eng.score.parts.map((p) => [`  ${p.label} (${p.weight})`, `${p.pts.toFixed(1)} — ${p.note}`] as [string, string]) : []),
        ['Flags', eng.flags.length ? eng.flags.join('; ') : 'None'],
        ['Loss at minimum load', `${eng.tech.lossPctMin.toFixed(1)} % (${eng.tech.lossVerdict}); delivered ${eng.tech.deliveredMinC.toFixed(1)} °C vs need ${eng.tech.needC} °C`],
        ['Efficiency KPIs', `transport ${eng.kpi.transportPct.toFixed(1)} %, leverage ${Math.round(eng.kpi.leverage)}×, utilisation ${eng.kpi.utilisationPct.toFixed(0)} %, recovery ${eng.kpi.recoveryPct.toFixed(0)} %`],
        ['CO₂ avoided', `${fmt(eng.kpi.co2t)} t/yr`],
        ...(eng.score ? [['Capex · payback · IRR', `${inr(eng.econ.capex)} · ${eng.econ.payback.toFixed(1)} yr · ${eng.econ.irr != null ? eng.econ.irr.toFixed(0) : '—'} %`] as [string, string],
          ['LCOH vs avoided cost · heat price', `₹${fmt(eng.econ.lcoh)} vs ₹${fmt(eng.econ.avoided)} per MWh · price ₹${fmt(eng.econ.price)}/MWh`] as [string, string],
          ['Buyer saving · supplier margin', `${inr(eng.econ.buyerSaving)}/yr · ${inr(eng.econ.supplierMargin)}/yr`] as [string, string]] : eng.alternatives.map((a) => ['Alternative', a] as [string, string])),
      ] as [string, string][] }] : []),
      ...(best ? [{ title: '4c. Infrastructure (preliminary route screen)', rows: [
        ['Suggested route', `${best.name} — ${best.lengthKm.toFixed(1)} km, DN${best.dn}`],
        ['Crossings', `${best.crossings.river} river, ${best.crossings.highway} highway, ${best.crossings.rail} rail`],
        ['Installation cost', inr(best.capexTotal)], ['Heat lost in transit', `${fmt(best.lossKW)} kW (${best.lossPct.toFixed(1)} % design, ${best.lossPctMin.toFixed(1)} % at minimum load — ${best.lossVerdict})`],
        ['Pumping power', `${fmt(best.pumpingKW)} kW`],
      ] as [string, string][] }] : []),
      { title: '5. Estimated usable heat and economics', rows: [
        ['Estimated useful heat', `${fmt(f.usefulKW)} kW · ${fmt(f.usefulMWh)} MWh/yr`],
        ['Estimated annual energy savings', `${inr(f.savingsINR)} / yr`],
        ['Estimated capital cost', inr(f.capexINR)], ['Estimated annual operating cost', `${inr(f.annualCostINR)} / yr`],
        ['Estimated net annual savings', `${inr(f.netINR)} / yr`],
        ['Estimated simple payback', isFinite(f.paybackYears) ? `${f.paybackYears.toFixed(1)} years` : 'Does not pay back'],
        ['ROI (year 1)', `${f.roiPct.toFixed(1)} %`],
        [`NPV (${i.projectLife} yr @ ${i.discountPct} %)`, inr(f.npv10)],
        ['IRR', f.irrPct != null ? `${f.irrPct.toFixed(1)} %` : '—'],
        ['Estimated CO₂ avoided', `${fmt(f.co2t)} t/yr`],
      ] },
      { title: '6. Technical assumptions', bullets: [
        `Usable heat fraction ${i.usableFraction}, heat-transfer efficiency ${i.efficiency}, ${fmt(i.hoursPerYear)} operating h/yr.`,
        `Displaced fuel: ${FUELS[i.fuel].label}, boiler efficiency ${i.boilerEfficiency}, ${inr(i.altCostPerKWh)}/kWh of heat.`,
        ...ASSUMPTIONS,
      ] },
      { title: '7. Missing information', bullets: m.missing.length ? m.missing : ['None flagged by the screening engine.'] },
      { title: '8. Required technical checks', bullets: m.checks },
      { title: '9. Risks and limitations', bullets: [
        ...m.concerns,
        ...(m.heatPumpNote ? [m.heatPumpNote] : []),
        'Supplier production changes or shutdowns directly interrupt heat supply.',
        'Actual feasibility requires: ' + REQUIRED_WORK.join('; ') + '.',
      ] },
    ],
  };
}

export function reportToText(r: ReportData): string {
  const lines = [r.title.toUpperCase(), r.subtitle, `Ref ${r.ref} · Generated ${r.generated}`, `Screening result: ${r.score}`, ''];
  for (const s of r.sections) {
    lines.push(s.title.toUpperCase());
    s.rows?.forEach(([k, v]) => lines.push(`  ${k}: ${v}`));
    s.bullets?.forEach((b) => lines.push(`  • ${b}`));
    lines.push('');
  }
  lines.push('HEATBRIDGE — demo MVP. Fictional data. Not engineering advice.');
  return lines.join('\n');
}

// pdf-lib standard fonts only cover WinAnsi; map the few symbols we use.
const pdfSafe = (t: string) => t
  .replace(/₹/g, 'Rs ').replace(/≈/g, '~').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->')
  .replace(/[—–]/g, '-').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/·/g, '-').replace(/×/g, 'x')
  .replace(/CO₂/g, 'CO2').replace(/₂/g, '2').replace(/³/g, '3').replace(/²/g, '2').replace(/•/g, '-')
  .replace(/[^\x20-\x7E°\n]/g, '');

export async function reportToPdf(r: ReportData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(r.title); doc.setAuthor('HEATBRIDGE demo'); doc.setSubject(r.subtitle);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 48;
  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const ink = rgb(0.1, 0.12, 0.18), muted = rgb(0.4, 0.43, 0.5), heat = rgb(0.92, 0.48, 0.05), cool = rgb(0.03, 0.57, 0.7);

  const wrap = (text: string, f: PDFFont, size: number, width: number) => {
    const words = pdfSafe(text).split(/\s+/); const out: string[] = []; let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (f.widthOfTextAtSize(t, size) > width && line) { out.push(line); line = w; } else line = t;
    }
    if (line) out.push(line);
    return out;
  };
  const ensure = (h: number) => { if (y - h < M + 20) { footer(); page = doc.addPage([W, H]); y = H - M; } };
  const footer = () => {
    page.drawText(pdfSafe('HEATBRIDGE · Preliminary estimate · Fictional demo data · Not engineering-certified'), { x: M, y: 28, size: 7.5, font, color: muted });
    page.drawText(`Page ${doc.getPageCount()}`, { x: W - M - 40, y: 28, size: 7.5, font, color: muted });
  };

  page.drawRectangle({ x: 0, y: H - 6, width: W / 2, height: 6, color: heat });
  page.drawRectangle({ x: W / 2, y: H - 6, width: W / 2, height: 6, color: cool });
  page.drawText('HEATBRIDGE', { x: M, y, size: 11, font: bold, color: heat }); y -= 26;
  for (const l of wrap(r.title, bold, 18, W - 2 * M)) { page.drawText(l, { x: M, y, size: 18, font: bold, color: ink }); y -= 22; }
  page.drawText(pdfSafe(r.subtitle), { x: M, y, size: 12, font, color: ink }); y -= 16;
  page.drawText(pdfSafe(`Ref ${r.ref}  -  Generated ${r.generated}  -  Screening result: ${r.score}`), { x: M, y, size: 8.5, font, color: muted }); y -= 22;

  for (const s of r.sections) {
    ensure(40);
    page.drawText(pdfSafe(s.title), { x: M, y, size: 11.5, font: bold, color: ink }); y -= 6;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: rgb(0.85, 0.86, 0.9) }); y -= 13;
    for (const [k, v] of s.rows ?? []) {
      const lines = wrap(v, font, 9, W - 2 * M - 180);
      ensure(lines.length * 12 + 2);
      page.drawText(pdfSafe(k), { x: M, y, size: 9, font: bold, color: muted });
      lines.forEach((l, idx) => page.drawText(l, { x: M + 180, y: y - idx * 12, size: 9, font, color: ink }));
      y -= lines.length * 12 + 3;
    }
    for (const b of s.bullets ?? []) {
      const lines = wrap(b, font, 9, W - 2 * M - 14);
      ensure(lines.length * 12 + 2);
      page.drawText('-', { x: M + 2, y, size: 9, font, color: heat });
      lines.forEach((l, idx) => page.drawText(l, { x: M + 14, y: y - idx * 12, size: 9, font, color: ink }));
      y -= lines.length * 12 + 3;
    }
    y -= 10;
  }
  footer();
  return doc.save();
}
