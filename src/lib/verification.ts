// Fake-registration screening. Runs automatic checks on a company registration and returns a trust
// score with reasons. Real deployments would also call the GST portal / MCA21 APIs and verify the
// uploaded documents; here everything is checked offline against the registration itself.
import type { AppState, DemandClaim, Facility, HeatClaim, PollutionDoc, PollutionReport, Registration, SourceType } from '../types';
import { FUELS } from './util';

export type CheckResult = 'pass' | 'warn' | 'fail' | 'na';
export interface Check { group: 'Identity' | 'Contact' | 'Location' | 'Heat claims' | 'Heat truth' | 'Pollution report' | 'Uploaded pollution documents' | 'Documents'; label: string; result: CheckResult; detail: string; weight: number; critical?: boolean }
export interface TrustReport { score: number; verdict: 'genuine' | 'review' | 'fake'; verdictLabel: string; checks: Check[]; fails: number; warns: number }

const GST_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const GSTIN_SHAPE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const STATE_CODES: Record<string, string> = {
  '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
  '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal',
  '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra & Nagar Haveli and Daman & Diu', '27': 'Maharashtra', '29': 'Karnataka',
  '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman & Nicobar', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh',
};
const PAN_TYPES: Record<string, string> = { C: 'Company', P: 'Individual', F: 'Firm / LLP', H: 'Hindu undivided family', A: 'Association of persons', T: 'Trust', B: 'Body of individuals', G: 'Government', L: 'Local authority', J: 'Artificial juridical person' };
export const FREE_MAIL = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'rediffmail.com', 'icloud.com', 'proton.me', 'protonmail.com', 'aol.com', 'zoho.com', 'live.com'];

/** GSTIN check digit (mod-36 algorithm used by the GST system). */
export function gstinCheckDigit(first14: string) {
  let sum = 0;
  for (let i = 0; i < 14; i++) { const p = GST_CHARS.indexOf(first14[i]) * (i % 2 === 0 ? 1 : 2); sum += Math.floor(p / 36) + (p % 36); }
  return GST_CHARS[(36 - (sum % 36)) % 36];
}

export interface GstinInfo { ok: boolean; shape: boolean; checksum: boolean | null; expected: string | null; state: string | null; pan: string | null; panType: string | null; entity: string | null }
export function decodeGstin(raw: string): GstinInfo {
  const g = raw.trim().toUpperCase();
  const shape = GSTIN_SHAPE.test(g);
  if (!shape) return { ok: false, shape, checksum: null, expected: null, state: null, pan: null, panType: null, entity: null };
  const expected = gstinCheckDigit(g.slice(0, 14));
  const checksum = expected === g[14];
  return { ok: checksum && !!STATE_CODES[g.slice(0, 2)], shape, checksum, expected, state: STATE_CODES[g.slice(0, 2)] ?? null, pan: g.slice(2, 12), panType: PAN_TYPES[g[5]] ?? 'Unknown type', entity: g[12] };
}

// Typical temperature window for each declared source type (°C) — wider than real practice on purpose.
const TEMP_RANGE: Record<SourceType, [number, number]> = {
  'Blast furnace exhaust gas': [80, 350], 'Coke oven flue gas': [150, 400], 'Sinter plant exhaust': [80, 500], 'Reheating furnace exhaust': [250, 800],
  'Boiler exhaust': [110, 320], 'Industrial cooling water': [25, 95], 'Kiln exhaust': [150, 500], 'Other waste-heat stream': [30, 1200],
};

/** Physical upper bound on the heat in a declared stream, from its flow and temperature. */
export function maxHeatFromFlow(c: HeatClaim): number | null {
  const n = Number((c.flow.match(/[\d,.]+/)?.[0] ?? '').replace(/,/g, ''));
  if (!n) return null;
  if (/Nm|m³\/h|m3\/h/i.test(c.flow) && c.medium === 'gas') return (n * 1.35 * Math.max(0, c.tempC - 60)) / 3600; // 1.35 kJ/Nm³K, cooled to 60 °C
  if (/m³\/h|m3\/h/i.test(c.flow)) return (n * 1000 * 4.19 * Math.max(0, c.tempC - 30)) / 3600; // water cooled to 30 °C
  return null;
}

export interface CheckInput {
  id: string; legalName: string; gstin: string; cin: string; licence: string; email: string; phone: string; state: string | null;
  x: number; y: number; docs: string[]; signatory: string; claims: HeatClaim[];
  demandClaims: DemandClaim[]; pollution: PollutionReport | null; industry: string; pollutionDoc: PollutionDoc | null;
}

export function inputFromRegistration(r: Registration): CheckInput {
  return { id: r.id, legalName: r.legalName, gstin: r.gstin, cin: r.cin, licence: r.licence, email: r.email, phone: r.phone, state: r.state, x: r.x, y: r.y, docs: r.docs, signatory: r.signatory, claims: r.claims, demandClaims: r.demandClaims ?? [], pollution: r.pollution, industry: r.industry, pollutionDoc: r.pollutionDoc };
}
export function inputFromFacility(f: Facility, s: AppState): CheckInput {
  const owner = s.users.find((u) => u.facilityId === f.id && u.orgRole === 'admin');
  return {
    id: f.id, legalName: f.org?.legalName ?? f.name, gstin: f.org?.gstin ?? '', cin: f.org?.cin ?? '', licence: f.org?.licence ?? '', email: owner?.email ?? f.contactEmail,
    phone: f.contactPhone, state: /odisha|varuna|riverside|fictional/i.test(f.address) ? 'Odisha' : null, x: f.x, y: f.y, docs: f.org?.docs ?? [], signatory: f.org?.signatory ?? '',
    claims: s.sources.filter((x) => x.facilityId === f.id && x.tempC != null && x.powerKW != null).map((x) => ({ type: x.type, medium: x.medium, tempC: x.tempC!, powerKW: x.powerKW!, flow: x.flow })),
    demandClaims: s.demands.filter((d) => d.facilityId === f.id && d.tempC != null && d.powerKW != null).map((d) => ({ process: d.process, tempC: d.tempC!, powerKW: d.powerKW!, hoursPerDay: d.hoursPerDay ?? 24, daysPerYear: d.daysPerYear ?? 365, fuel: d.fuel, annualSpendINR: d.annualSpendINR })),
    pollution: f.pollution ?? null, industry: f.industry, pollutionDoc: f.org?.pollutionDoc ?? null,
  };
}


/** Recognised environmental laboratories (simulated list; a live system would use the NABL / MoEF&CC registers). */
export const RECOGNISED_LABS = ['Eastern Analytical Services (NABL-accredited, simulated)', 'Kalinga Environmental Lab (NABL-accredited, simulated)', 'Odisha Env Testing Centre (MoEF&CC-recognised, simulated)'];

/** Look up a consent-to-operate number in the (simulated) pollution-board register. */
export function lookupConsent(s: AppState, ctoNumber: string): PollutionReport | null {
  const n = ctoNumber.trim().toUpperCase();
  if (!n) return null;
  return s.facilities.find((f) => f.pollution?.ctoNumber.toUpperCase() === n)?.pollution ?? s.registrations.find((r) => r.pollution?.ctoNumber.toUpperCase() === n)?.pollution ?? null;
}
const normName = (x: string) => x.toLowerCase().replace(/\(fictional\)|\b(m\/s|pvt|private|ltd|limited|llp|the|co|company)\b|[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export const sameHolder = (a: string, b: string) => { const x = normName(a), y = normName(b); return !!x && !!y && (x === y || x.startsWith(y) || y.startsWith(x)); };

/** All uploaded files on the platform, to catch the same file submitted by two companies. */
function otherFiles(s: AppState, selfId: string) {
  const out: { sha: string; owner: string; at: string }[] = [];
  for (const f of s.facilities) if (f.id !== selfId && f.org?.pollutionDoc) { const d = f.org.pollutionDoc; out.push({ sha: d.sha256, owner: f.name, at: d.uploadedAt }); if (d.stack) out.push({ sha: d.stack.sha256, owner: f.name, at: d.uploadedAt }); }
  for (const r of s.registrations) if (r.id !== selfId && r.pollutionDoc) { const d = r.pollutionDoc; out.push({ sha: d.sha256, owner: r.legalName.replace(' (fictional)', ''), at: d.uploadedAt }); if (d.stack) out.push({ sha: d.stack.sha256, owner: r.legalName.replace(' (fictional)', ''), at: d.uploadedAt }); }
  return out;
}

export interface DocField { label: string; doc: string; register: string; ok: boolean | null }
/** Field-by-field comparison of the uploaded certificate with the register entry. */
export function compareConsent(d: PollutionDoc, reg: PollutionReport | null): DocField[] {
  return [
    { label: 'Consent number', doc: d.ctoNumber, register: reg ? reg.ctoNumber : 'not in register', ok: !!reg },
    { label: 'Holder', doc: d.holderName, register: reg?.holder.replace(' (fictional)', '') ?? '—', ok: reg ? sameHolder(d.holderName, reg.holder) : null },
    { label: 'Issued on', doc: d.issuedOn, register: reg?.issuedOn ?? '—', ok: reg ? d.issuedOn === reg.issuedOn : null },
    { label: 'Valid until', doc: d.validUntil, register: reg?.ctoValidUntil ?? '—', ok: reg ? d.validUntil === reg.ctoValidUntil : null },
    { label: 'Category', doc: d.category, register: reg?.category ?? '—', ok: reg ? d.category === reg.category : null },
    { label: 'Verification code', doc: d.verificationCode, register: reg ? `${reg.verificationCode.slice(0, 6)}••••` : '—', ok: reg ? d.verificationCode.toUpperCase() === reg.verificationCode : null },
  ];
}

/** Checks on the pollution documents the company uploaded. */
export function documentChecks(i: CheckInput, s: AppState): Check[] {
  const G = 'Uploaded pollution documents' as const;
  const d = i.pollutionDoc;
  if (!d) return [{ group: G, label: 'Consent to operate uploaded', result: 'fail', detail: 'No pollution-board consent certificate uploaded — required for every industrial plant before it can list heat.', weight: 10 }];
  const c: Check[] = [];
  const okType = /pdf|jpe?g|png/i.test(d.mime), okSize = d.sizeKB >= 20 && d.sizeKB <= 10240;
  c.push({ group: G, label: 'Certificate file', result: okType && okSize ? 'pass' : 'warn', weight: 2, detail: `${d.fileName} · ${d.sizeKB.toLocaleString('en-IN')} KB · ${d.mime}${okType ? '' : ' — unsupported type'}${okSize ? '' : ' — unusual size for a scanned certificate'}.` });
  const others = otherFiles(s, i.id);
  const earlier = others.find((o) => o.sha === d.sha256 && o.at < d.uploadedAt);
  const copiedBy = others.filter((o) => o.sha === d.sha256 && o.at >= d.uploadedAt);
  c.push(earlier ? { group: G, label: 'File not used by another company', result: 'fail', critical: true, weight: 12, detail: `This exact file (same SHA-256 fingerprint) was already submitted by ${earlier.owner} — a copied certificate.` }
    : { group: G, label: 'File not used by another company', result: 'pass', weight: 12, detail: `Original file, fingerprint ${d.sha256.slice(0, 12)}…${copiedBy.length ? ` (note: a later applicant, ${copiedBy[0].owner}, submitted a copy of it)` : ''}` });
  const reg = lookupConsent(s, d.ctoNumber);
  if (!reg) c.push({ group: G, label: 'Consent number in board register', result: 'warn', weight: 10, detail: `${d.ctoNumber} was not found in the register — a typo, a very new consent, or a forged number. Verify with the board before approving.` });
  else {
    c.push({ group: G, label: 'Consent number in board register', result: 'pass', weight: 10, detail: `${reg.ctoNumber} found (${reg.authority.replace(' (simulated record)', '')}).` });
    const holderOk = sameHolder(reg.holder, i.legalName) && sameHolder(d.holderName, i.legalName);
    c.push(holderOk ? { group: G, label: 'Certificate belongs to this company', result: 'pass', weight: 14, detail: `Register holder: ${reg.holder.replace(' (fictional)', '')}.` }
      : { group: G, label: 'Certificate belongs to this company', result: 'fail', critical: true, weight: 14, detail: `In the register, ${reg.ctoNumber} belongs to ${reg.holder.replace(' (fictional)', '')} — not ${i.legalName.replace(' (fictional)', '')}.${sameHolder(d.holderName, i.legalName) ? ' The name on the uploaded document has been changed.' : ''}` });
    const dateOk = d.validUntil === reg.ctoValidUntil && d.issuedOn === reg.issuedOn;
    c.push(dateOk ? { group: G, label: 'Dates match the register', result: 'pass', weight: 10, detail: `Issued ${reg.issuedOn}, valid until ${reg.ctoValidUntil}.` }
      : { group: G, label: 'Dates match the register', result: 'fail', critical: true, weight: 10, detail: `Document says valid until ${d.validUntil}${d.issuedOn !== reg.issuedOn ? `, issued ${d.issuedOn}` : ''}; register says ${reg.ctoValidUntil} — the certificate appears altered.` });
    c.push(d.category === reg.category ? { group: G, label: 'Category matches the register', result: 'pass', weight: 4, detail: `${reg.category} category.` }
      : { group: G, label: 'Category matches the register', result: 'fail', weight: 4, detail: `Document shows ${d.category}; register shows ${reg.category}.` });
    c.push(d.verificationCode.toUpperCase() === reg.verificationCode ? { group: G, label: 'Verification code / QR matches', result: 'pass', weight: 6, detail: 'The code printed on the certificate matches the board’s record.' }
      : { group: G, label: 'Verification code / QR matches', result: 'fail', weight: 6, detail: `Code on the document (${d.verificationCode}) does not match the board’s record.` });
  }
  const exp = +new Date(d.validUntil) < Date.now();
  c.push(exp ? { group: G, label: 'Consent currently valid', result: 'warn', weight: 5, detail: `The uploaded consent expired on ${d.validUntil}. Ask for the renewed consent or the board’s renewal acknowledgement.` }
    : { group: G, label: 'Consent currently valid', result: 'pass', weight: 5, detail: `Valid until ${d.validUntil}.` });
  const st = d.stack;
  if (!st) c.push({ group: G, label: 'Stack monitoring report uploaded', result: i.claims.some((h) => h.medium === 'gas') ? 'warn' : 'na', weight: i.claims.some((h) => h.medium === 'gas') ? 4 : 0, detail: i.claims.some((h) => h.medium === 'gas') ? 'No stack monitoring report uploaded for the declared exhaust stream.' : 'Not needed — no flue-gas stream declared.' });
  else {
    c.push(RECOGNISED_LABS.includes(st.lab) ? { group: G, label: 'Stack report from a recognised lab', result: 'pass', weight: 4, detail: st.lab }
      : { group: G, label: 'Stack report from a recognised lab', result: 'fail', weight: 4, detail: `“${st.lab}” is not on the list of accredited / recognised laboratories.` });
    const ageM = (Date.now() - +new Date(st.reportDate)) / (30.44 * 86400000);
    c.push({ group: G, label: 'Stack report is recent', result: ageM <= 6 ? 'pass' : ageM <= 12 ? 'warn' : 'fail', weight: 3, detail: `Tested ${st.reportDate} (${Math.round(ageM)} months ago; should be within 6).` });
    const sdup = others.find((o) => o.sha === st.sha256 && o.at < d.uploadedAt);
    if (sdup) c.push({ group: G, label: 'Stack report not reused', result: 'fail', weight: 6, detail: `Same file already submitted by ${sdup.owner}.` });
    const regStack = reg?.stacks.find((k) => k.id === st.stackId || k.attachedTo === st.attachedTo);
    if (regStack && st.tempC != null && st.flowNm3h != null) {
      const ok = Math.abs(st.tempC - regStack.tempC) / regStack.tempC <= 0.15 && Math.abs(st.flowNm3h - regStack.flowNm3h) / regStack.flowNm3h <= 0.2;
      c.push({ group: G, label: 'Report figures match board / CEMS data', result: ok ? 'pass' : 'fail', weight: 6, detail: `Report: ${st.tempC} °C, ${st.flowNm3h.toLocaleString('en-IN')} Nm³/h · board record ${regStack.id}: ${regStack.tempC} °C, ${regStack.flowNm3h.toLocaleString('en-IN')} Nm³/h.` });
    } else c.push({ group: G, label: 'Report figures match board / CEMS data', result: 'warn', weight: 6, detail: reg ? 'The board record has no matching stack to compare with.' : 'No board record to compare with.' });
  }
  return c;
}

export function checkRegistration(i: CheckInput, s: AppState): TrustReport {
  const c: Check[] = [];
  const g = decodeGstin(i.gstin);
  // ---- identity
  if (!i.gstin) c.push({ group: 'Identity', label: 'GSTIN provided', result: 'fail', detail: 'No GSTIN on file — identity cannot be confirmed.', weight: 25, critical: true });
  else if (!g.shape) c.push({ group: 'Identity', label: 'GSTIN format', result: 'fail', detail: `“${i.gstin}” is not a 15-character GSTIN.`, weight: 25, critical: true });
  else {
    c.push(g.checksum
      ? { group: 'Identity', label: 'GSTIN check digit', result: 'pass', detail: 'The last character matches the GST mod-36 check digit.', weight: 20 }
      : { group: 'Identity', label: 'GSTIN check digit', result: 'fail', detail: `Check digit should be “${g.expected}” but is “${i.gstin.slice(-1)}” — a typo or an invented number.`, weight: 20 });
    const stOk = g.state && i.state && g.state.toLowerCase() === i.state.toLowerCase();
    c.push(stOk ? { group: 'Identity', label: 'State code matches address', result: 'pass', detail: `GSTIN state ${i.gstin.slice(0, 2)} = ${g.state}.`, weight: 12 }
      : { group: 'Identity', label: 'State code matches address', result: 'fail', detail: `GSTIN is registered in ${g.state ?? 'an unknown state'} (code ${i.gstin.slice(0, 2)}) but the plant address is in ${i.state ?? 'an unknown state'}.`, weight: 12, critical: true });
    const isCo = /\b(ltd|limited|pvt|private)\b/i.test(i.legalName);
    const t = i.gstin[5];
    c.push(!isCo || t === 'C' ? { group: 'Identity', label: 'PAN type fits a company', result: 'pass', detail: `PAN holder type: ${g.panType}.`, weight: 8 }
      : { group: 'Identity', label: 'PAN type fits a company', result: 'fail', detail: `Name says “Ltd / Pvt Ltd” but the PAN inside the GSTIN belongs to: ${g.panType}.`, weight: 8 });
    const first = i.legalName.replace(/^(m\/s\.?|the|shree|shri|sri)\s+/i, '').trim()[0]?.toUpperCase();
    const panLetter = i.gstin[6];
    c.push(first === panLetter || /^(shree|shri|sri)\s/i.test(i.legalName) && i.legalName.split(/\s+/)[1]?.[0]?.toUpperCase() === panLetter
      ? { group: 'Identity', label: 'PAN name letter', result: 'pass', detail: `5th PAN letter “${panLetter}” matches the company name.`, weight: 4 }
      : { group: 'Identity', label: 'PAN name letter', result: 'warn', detail: `5th PAN letter is “${panLetter}”, company name starts with “${first ?? '?'}”.`, weight: 4 });
    const dup = s.facilities.find((f) => f.org?.gstin === i.gstin.toUpperCase() && f.id !== i.id) ?? s.registrations.find((r) => r.gstin === i.gstin.toUpperCase() && r.id !== i.id && r.status !== 'rejected');
    c.push(dup ? { group: 'Identity', label: 'GSTIN not already used', result: 'fail', detail: `Already used by ${'name' in dup ? dup.name : dup.legalName}.`, weight: 20, critical: true }
      : { group: 'Identity', label: 'GSTIN not already used', result: 'pass', detail: 'No other account uses this GSTIN.', weight: 20 });
  }
  c.push(/^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(i.cin) || /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/.test(i.cin) || /^DEMO-CIN-\d+$/.test(i.cin)
    ? { group: 'Identity', label: 'CIN / Udyam number', result: 'pass', detail: 'Corporate identity number has a valid format.', weight: 5 }
    : { group: 'Identity', label: 'CIN / Udyam number', result: 'warn', detail: i.cin ? 'CIN format not recognised.' : 'No CIN or Udyam number given.', weight: 5 });
  // ---- contact
  const domain = i.email.split('@')[1]?.toLowerCase() ?? '';
  c.push(FREE_MAIL.includes(domain) ? { group: 'Contact', label: 'Official email domain', result: 'fail', detail: `Registered with personal webmail (@${domain}) instead of a company domain.`, weight: 12 }
    : domain ? { group: 'Contact', label: 'Official email domain', result: 'pass', detail: `Company domain @${domain}.`, weight: 12 } : { group: 'Contact', label: 'Official email domain', result: 'warn', detail: 'No email on file.', weight: 12 });
  const norm = (p: string) => p.replace(/\D/g, '').slice(-10);
  const phoneDup = i.phone && s.facilities.find((f) => f.id !== i.id && norm(f.contactPhone) === norm(i.phone));
  c.push(phoneDup ? { group: 'Contact', label: 'Phone not used by another company', result: 'fail', detail: `Same phone number as ${phoneDup.name}.`, weight: 10 }
    : { group: 'Contact', label: 'Phone not used by another company', result: 'pass', detail: 'Phone number is unique on the platform.', weight: 10 });
  c.push(/authori[sz]ed signatory|director|ceo|managing|head of|plant head|general manager/i.test(i.signatory)
    ? { group: 'Contact', label: 'Registered by an authorised person', result: 'pass', detail: i.signatory, weight: 6 }
    : { group: 'Contact', label: 'Registered by an authorised person', result: 'warn', detail: i.signatory ? `“${i.signatory}” is not normally an authorised signatory.` : 'Signatory not stated.', weight: 6 });
  // ---- location
  const inRegion = i.x >= 0 && i.x <= 60 && i.y >= 0 && i.y <= 40;
  c.push(inRegion ? { group: 'Location', label: 'Inside the service region', result: 'pass', detail: 'Site lies inside the mapped industrial corridor.', weight: 5 }
    : { group: 'Location', label: 'Inside the service region', result: 'warn', detail: 'Site is outside the mapped region — location cannot be cross-checked against map layers.', weight: 5 });
  const near = (a: { x: number; y: number }, r: number) => Math.hypot(a.x - i.x, a.y - i.y) <= r;
  const cl = s.clusters.find((k) => near(k, k.r + 1.5));
  const hs = s.hotspots.find((h) => near(h, 2));
  c.push(cl || hs ? { group: 'Location', label: 'Industrial land use at the site', result: 'pass', detail: cl ? `Inside ${cl.name} (simulated map layer).` : `Near thermal hotspot ${hs!.name} (simulated).`, weight: 6 }
    : inRegion ? { group: 'Location', label: 'Industrial land use at the site', result: 'warn', detail: 'No industrial footprint or thermal hotspot mapped at this location (simulated layers).', weight: 6 } : { group: 'Location', label: 'Industrial land use at the site', result: 'na', detail: 'Outside mapped area.', weight: 0 });
  // ---- heat claims
  if (!i.claims.length) c.push({ group: 'Heat claims', label: 'Heat stream declared', result: 'na', detail: 'No heat stream declared yet (buyer-only or new account).', weight: 0 });
  for (const h of i.claims) {
    const [lo, hi] = TEMP_RANGE[h.type];
    c.push(h.tempC >= lo && h.tempC <= hi ? { group: 'Heat claims', label: `${h.type}: temperature plausible`, result: 'pass', detail: `${h.tempC} °C is within the usual ${lo}–${hi} °C.`, weight: 8 }
      : { group: 'Heat claims', label: `${h.type}: temperature plausible`, result: 'fail', detail: `${h.tempC} °C is outside the usual ${lo}–${hi} °C for this kind of stream.`, weight: 8 });
    const max = maxHeatFromFlow(h);
    if (max == null) c.push({ group: 'Heat claims', label: `${h.type}: power vs flow`, result: 'warn', detail: 'Flow rate not given — claimed power cannot be checked.', weight: 8 });
    else { const ratio = h.powerKW / max;
      c.push(ratio <= 1.05 ? { group: 'Heat claims', label: `${h.type}: power vs flow`, result: 'pass', detail: `Claimed ${h.powerKW.toLocaleString('en-IN')} kW ≤ physical maximum ≈ ${Math.round(max).toLocaleString('en-IN')} kW for ${h.flow}.`, weight: 8 }
        : { group: 'Heat claims', label: `${h.type}: power vs flow`, result: ratio <= 1.4 ? 'warn' : 'fail', detail: `Claimed ${h.powerKW.toLocaleString('en-IN')} kW is ${ratio.toFixed(1)}× the physical maximum (≈ ${Math.round(max).toLocaleString('en-IN')} kW) for ${h.flow}.`, weight: 8 }); }
  }
  // ---- truth of heat produced / required, cross-checked against independent records
  const P = i.pollution;
  const fuelKW = P ? P.fuel.reduce((a, f) => a + (f.amount * f.kWhPerUnit) / 24, 0) : null;
  const stackHeat = (t: number, q: number) => (q * 1.35 * Math.max(0, t - 60)) / 3600;
  for (const h of i.claims.filter((x) => x.medium === 'gas')) {
    const st = P?.stacks.find((k) => k.attachedTo === h.type);
    if (!st) { c.push({ group: 'Heat truth', label: `${h.type}: stack monitoring report`, result: P ? 'warn' : 'fail', detail: P ? 'No stack report for this process in the pollution record — temperature and flow cannot be confirmed.' : 'No pollution-board record — the claimed exhaust cannot be confirmed.', weight: 8 }); continue; }
    const dT = Math.abs(h.tempC - st.tempC) / st.tempC;
    c.push({ group: 'Heat truth', label: `${h.type}: temperature vs stack report`, result: dT <= 0.15 ? 'pass' : dT <= 0.3 ? 'warn' : 'fail', weight: 8,
      detail: `Claimed ${h.tempC} °C · stack ${st.id} measured ${st.tempC} °C on ${st.monitored} (${dT <= 0.15 ? 'consistent' : `${Math.round(dT * 100)} % off`}).` });
    const q = Number((h.flow.match(/[\d,.]+/)?.[0] ?? '').replace(/,/g, ''));
    if (q) { const dQ = Math.abs(q - st.flowNm3h) / st.flowNm3h;
      c.push({ group: 'Heat truth', label: `${h.type}: flow vs stack report`, result: dQ <= 0.2 ? 'pass' : dQ <= 0.4 ? 'warn' : 'fail', weight: 6, detail: `Claimed ${q.toLocaleString('en-IN')} Nm³/h · measured ${st.flowNm3h.toLocaleString('en-IN')} Nm³/h.` }); }
    const mx = stackHeat(st.tempC, st.flowNm3h); const r = h.powerKW / Math.max(1, mx);
    c.push({ group: 'Heat truth', label: `${h.type}: heat recomputed from stack data`, result: r <= 1.1 ? 'pass' : r <= 1.4 ? 'warn' : 'fail', weight: 10,
      detail: `Measured stack conditions can give at most ≈ ${Math.round(mx).toLocaleString('en-IN')} kW; claimed ${h.powerKW.toLocaleString('en-IN')} kW${r > 1.1 ? ` (${r.toFixed(1)}× too high)` : ''}.` });
  }
  const supplyKW = i.claims.reduce((a, h) => a + h.powerKW, 0);
  if (supplyKW > 0) c.push(fuelKW == null ? { group: 'Heat truth', label: 'Waste heat vs fuel burned', result: 'fail', detail: 'No consented fuel use on record — cannot confirm the plant burns enough fuel to release this heat.', weight: 8 }
    : { group: 'Heat truth', label: 'Waste heat vs fuel burned', result: supplyKW <= 0.35 * fuelKW ? 'pass' : supplyKW <= 0.5 * fuelKW ? 'warn' : 'fail', weight: 8,
        detail: `Declared waste heat ${Math.round(supplyKW).toLocaleString('en-IN')} kW = ${Math.round((supplyKW / fuelKW) * 100)} % of the ≈ ${Math.round(fuelKW).toLocaleString('en-IN')} kW of fuel energy in the consent (plausible ≤ 35 %).` });
  for (const d of i.demandClaims) {
    const hours = d.hoursPerDay * d.daysPerYear;
    if (d.annualSpendINR) { const expected = d.powerKW * hours * FUELS[d.fuel].costPerKWhTh; const r = d.annualSpendINR / expected;
      c.push({ group: 'Heat truth', label: `Heat required: ${d.process} vs fuel bill`, result: r >= 0.6 && r <= 1.6 ? 'pass' : r >= 0.4 && r <= 2.5 ? 'warn' : 'fail', weight: 8,
        detail: `${d.powerKW.toLocaleString('en-IN')} kW for ${hours.toLocaleString('en-IN')} h/yr would cost ≈ ₹${(expected / 1e7).toFixed(2)} Cr in ${FUELS[d.fuel].label.toLowerCase()}; declared bill ₹${(d.annualSpendINR / 1e7).toFixed(2)} Cr${r < 0.6 ? ' — demand may be overstated' : r > 1.6 ? ' — bill higher than the stated demand' : ''}.` }); }
    if (fuelKW != null) { const need = d.powerKW / 0.85;
      c.push({ group: 'Heat truth', label: `Heat required: ${d.process} vs permitted fuel`, result: need <= fuelKW * 1.1 ? 'pass' : 'fail', weight: 6,
        detail: `Needs ≈ ${Math.round(need).toLocaleString('en-IN')} kW of fuel; consent allows ≈ ${Math.round(fuelKW).toLocaleString('en-IN')} kW.` }); }
    if (P?.boilerCapacityKW) c.push({ group: 'Heat truth', label: `Heat required: ${d.process} vs installed boiler`, result: d.powerKW <= P.boilerCapacityKW * 1.05 ? 'pass' : 'fail', weight: 5,
      detail: `Claimed ${d.powerKW.toLocaleString('en-IN')} kW; consented boiler capacity ${P.boilerCapacityKW.toLocaleString('en-IN')} kW.` });
  }
  // ---- pollution-board record
  if (!P) c.push({ group: 'Pollution report', label: 'Consent to operate (CTO)', result: 'fail', detail: 'No consent to operate found in the pollution board register — a running industrial plant must have one.', weight: 12 });
  else {
    const expired = +new Date(P.ctoValidUntil) < Date.now();
    c.push({ group: 'Pollution report', label: 'Consent to operate (CTO)', result: expired ? 'warn' : 'pass', weight: 12, detail: `${P.ctoNumber} · ${expired ? 'EXPIRED on' : 'valid until'} ${P.ctoValidUntil} · ${P.capacity}.` });
    const exp = /steel|cement|chemical|pharma|paper/i.test(i.industry) ? 'Red' : /food|dairy|textile/i.test(i.industry) ? 'Orange' : null;
    c.push(!exp || exp === P.category ? { group: 'Pollution report', label: 'Pollution category fits the industry', result: 'pass', detail: `${P.category} category${exp ? ` — expected for ${i.industry.toLowerCase()}` : ''}.`, weight: 4 }
      : { group: 'Pollution report', label: 'Pollution category fits the industry', result: 'warn', detail: `Registered as ${P.category} category, but ${i.industry.toLowerCase()} is normally ${exp}.`, weight: 4 });
    const v12 = P.violations.filter((v) => Date.now() - +new Date(v.date) <= 365 * 86400000);
    const over = P.stacks.filter((k) => k.pm > k.limits.pm || k.so2 > k.limits.so2 || k.nox > k.limits.nox);
    c.push({ group: 'Pollution report', label: 'Emission compliance (12 months)', result: v12.length === 0 && over.length === 0 ? 'pass' : v12.length + over.length <= 2 ? 'warn' : 'fail', weight: 6,
      detail: v12.length || over.length ? `${v12.length} recorded exceedance${v12.length === 1 ? '' : 's'}${v12[0] ? ` (latest: ${v12[0].parameter} ${v12[0].value} vs limit ${v12[0].limit} — ${v12[0].action.toLowerCase()})` : ''}${over.length ? `; latest stack test above limit on ${over.map((k) => k.id).join(', ')}` : ''}. Repeated breaches can lead to closure orders — a supply risk.` : 'No exceedances or notices in the last 12 months.' });
    c.push(P.cems ? { group: 'Pollution report', label: 'Online emission monitoring', result: 'pass', detail: 'Stack data streams to the regulator continuously, so stack figures are hard to fake.', weight: 3 }
      : P.category === 'Red' ? { group: 'Pollution report', label: 'Online emission monitoring', result: 'warn', detail: 'Red-category plant without online monitoring — stack figures rely on periodic tests.', weight: 3 }
      : { group: 'Pollution report', label: 'Online emission monitoring', result: 'na', detail: 'Not required for this category.', weight: 0 });
  }
  // ---- uploaded pollution documents
  if (i.pollutionDoc || i.claims.length || /steel|cement|chemical|paper|pharma|food|textile|dairy|other/i.test(i.industry)) c.push(...documentChecks(i, s));
  // ---- documents
  const has = (re: RegExp) => i.docs.some((d) => re.test(d));
  c.push(has(/gst/i) ? { group: 'Documents', label: 'GST certificate', result: 'pass', detail: 'Uploaded.', weight: 5 } : { group: 'Documents', label: 'GST certificate', result: 'fail', detail: 'Missing.', weight: 5 });
  c.push(has(/authori[sz]ation/i) ? { group: 'Documents', label: 'Authorisation letter', result: 'pass', detail: 'Uploaded.', weight: 5 } : { group: 'Documents', label: 'Authorisation letter', result: 'warn', detail: 'Missing — needed to prove the registrant may act for the company.', weight: 5 });
  c.push(i.licence && has(/licen[cs]e/i) ? { group: 'Documents', label: 'Factory / occupancy licence', result: 'pass', detail: `${i.licence} — uploaded.`, weight: 4 }
    : { group: 'Documents', label: 'Factory / occupancy licence', result: 'warn', detail: i.licence ? `Number ${i.licence} given, document not uploaded.` : 'Not provided.', weight: 4 });

  const lost = c.reduce((a, x) => a + (x.result === 'fail' ? x.weight : x.result === 'warn' ? x.weight / 2 : 0), 0);
  const total = c.reduce((a, x) => a + (x.result === 'na' ? 0 : x.weight), 0) || 1;
  let score = Math.round(100 * (1 - lost / total));
  const fails = c.filter((x) => x.result === 'fail').length, warns = c.filter((x) => x.result === 'warn').length;
  if (c.some((x) => x.critical && x.result === 'fail')) score = Math.min(score, 44);
  else if (c.some((x) => x.label === 'GSTIN check digit' && x.result === 'fail')) score = Math.min(score, 70); // could be a typo: always a human review
  const verdict = score >= 75 ? 'genuine' : score >= 45 ? 'review' : 'fake';
  return { score, verdict, verdictLabel: { genuine: 'Looks genuine', review: 'Needs manual review', fake: 'Likely fake' }[verdict], checks: c, fails, warns };
}

export const verdictTone = { genuine: 'green', review: 'amber', fake: 'red' } as const;
