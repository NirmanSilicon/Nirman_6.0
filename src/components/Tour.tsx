// Guided demo for hackathon judges: walks the full DISCOVER → CONNECT story in ~3 minutes.
import { useEffect, useState } from 'react';
import { LuArrowLeft, LuArrowRight, LuX, LuMinimize2, LuPlay, LuSend } from 'react-icons/lu';
import { useApp, type Intent, type Route } from '../lib/store';
import { Button } from './ui';
import { evaluatePair } from '../lib/matching';
import { inputsFromMatch } from '../lib/feasibility';
import { maybeAutoAccept, sendConnectionRequest } from '../lib/actions';

const KEY = 'hb-tour';
const read = () => { try { const v = sessionStorage.getItem(KEY); return v == null ? null : Number(v); } catch { return null; } };
const write = (v: number | null) => { try { if (v == null) sessionStorage.removeItem(KEY); else sessionStorage.setItem(KEY, String(v)); } catch { /* ignore */ } };

interface Step { title: string; body: string; route: Route; intent?: () => Intent; action?: 'connect' }

export function Tour() {
  const app = useApp();
  const { state, go, update, toast } = app;
  const [step, setStep] = useState<number | null>(read);
  const [min, setMin] = useState(false);

  useEffect(() => {
    const h = () => { setStep(read()); setMin(false); };
    window.addEventListener('hb-tour', h); return () => window.removeEventListener('hb-tour', h);
  }, []);

  const pair = () => {
    const s = state.sources.find((x) => x.id === 's-iv-reheat'), d = state.demands.find((x) => x.id === 'd-sunrise');
    const a = state.facilities.find((f) => f.id === 'f-ironvale'), b = state.facilities.find((f) => f.id === 'f-sunrise');
    return s && d && a && b ? evaluatePair(s, d, a, b) : null;
  };

  const STEPS: Step[] = [
    { title: '1 · The dashboard', body: 'You are signed in as Arjun Mehta, energy manager at Ironvale Steel Works — a fictional steel plant. The overview shows the plant’s streams, top matches and alerts. Every figure is tagged Simulated, Estimated or Verified.', route: 'overview' },
    { title: '2 · An industrial cluster', body: 'The schematic network map shows a fictional demo region. Orange = heat suppliers, blue = consumers, dashed rings = industrial clusters, red diamonds = simulated thermal hotspots. Lines are screened matches.', route: 'map', intent: () => ({ mapFocus: 'c-metals' }) },
    { title: '3 · Satellite Intelligence', body: 'Not every plant registers. Simulated thermal-anomaly hotspots flag places worth investigating — each with source, date, confidence and verification status. A hotspot is a lead, never a heat measurement.', route: 'satellite', intent: () => ({ hotspotId: 'h-01' }) },
    { title: '4 · The steel plant’s heat source', body: 'Ironvale registered its hot-strip-mill reheating furnace exhaust: about 420 °C and 6.2 MW, currently vented after a recuperator. Note the warning: registration does not prove recoverability.', route: 'sources' },
    { title: '4b · Real-time heat availability', body: 'Live (simulated) temperature, thermal power and operating hours for the stream, plus a supplier reliability score: can Ironvale deliver heat consistently, when a buyer needs it?', route: 'availability', intent: () => ({ availabilitySourceId: 's-iv-reheat' }) },
    { title: '4c · Shutdowns & alerts', body: 'How often does each supplier stop without warning? The Supply Continuity page shows 12 months of (simulated) outages, the chance of a stop in the next 30 days, the back-up cost for each buyer — and suppliers can alert connected buyers instantly.', route: 'shutdowns', intent: () => ({ shutdownSourceId: 's-iv-reheat' }) },
    { title: '5 · Run the Smart Matching Engine', body: 'The engine applies hard gates (distance, temperature after losses, power coverage, schedule, continuity) and then scores survivors. Notice: the cooling-water stream is rejected, the chemical plant is weak despite being closest.', route: 'matching', intent: () => ({ matchSourceId: 's-iv-reheat', autoRun: true }) },
    { title: '6 · Compatibility analysis', body: 'Sunrise Agro Foods, ≈ 8 km away: 92/100 (simulated). The breakdown explains why it matches, what is still missing, and which technical checks must happen before anyone spends money.', route: 'matching', intent: () => ({ matchSourceId: 's-iv-reheat', autoRun: true, matchDemandId: 'd-sunrise', openDetail: true }) },
    { title: '6b · Infrastructure feasibility', body: 'Three candidate pipeline routes with river, highway and rail crossings detected, pipe sizing, installation cost and heat lost in transit — plus the heat-grade check showing 420 °C exhaust can serve a 150 °C process.', route: 'infrastructure', intent: () => ({ infra: { sourceId: 's-iv-reheat', demandId: 'd-sunrise' } }) },
    { title: '6c · Heat loss predictor', body: 'How much heat survives the trip? Change distance, insulation, buried vs overhead and monsoon conditions: the predictor shows heat lost, arrival temperature, yearly cost of the loss and the cheapest way to cut it.', route: 'heatloss', intent: () => ({ heatloss: { sourceId: 's-iv-reheat', demandId: 'd-sunrise' } }) },
    { title: '6c+ · Engineering feasibility', body: 'The engineering screen runs ordered gates — safety, supply, distance, loss at minimum load, temperature, power, economics — then shows five efficiency KPIs, LCOH, IRR, who earns what, and HEATBRIDGE’s own revenue per link. The reference case reproduces the team guide: 3.8 % loss, 128 °C delivered, 2.9-year payback, score 74.', route: 'engineering', intent: () => ({ eng: { reference: true } }) },
    { title: '6d · Supply continuity risk', body: 'Will the heat keep coming? Shutdowns, maintenance, schedules and supplier trust (likelihood) × how critical the heat is and whether alternatives exist (impact) — plus a plan that lowers the risk. Note: the best match score is not always the safest supply.', route: 'continuity', intent: () => ({ continuity: { sourceId: 's-iv-reheat', demandId: 'd-sunrise' } }) },
    { title: '7 · Dynamic financial calculator', body: 'Prefilled from the match: CAPEX, OPEX, ROI, payback, NPV/IRR and CO₂ savings, recalculated live. Switch Conservative / Base / Optimistic scenarios or change any assumption.', route: 'feasibility', intent: () => { const m = pair(); return m ? { feasibility: { inputs: inputsFromMatch(m), sourceId: m.sourceId, demandId: m.demandId } } : {}; } },
    { title: '8 · Connect the businesses', body: 'Send a connection request to Sunrise Agro Foods. In this demo the fictional counterpart accepts automatically after a few seconds (clearly marked as simulated), opening a conversation thread.', route: 'messages', action: 'connect' },
    { title: '9 · Generate the report', body: 'A preliminary feasibility report bundles supplier, consumer, distance, compatibility, economics, assumptions, missing information and risks. Download it as a PDF.', route: 'reports', intent: () => ({ report: { sourceId: 's-iv-reheat', demandId: 'd-sunrise' } }) },
    { title: '10 · Fake-registration check', body: 'Only real companies can trade heat. Each registration is screened: GSTIN check digit and state, PAN type, duplicate phone or GSTIN, webmail and location — and the heat it claims to produce or need is cross-checked against its pollution-board record (stack temperature and flow, permitted fuel, boiler size) and its fuel bill. Uploaded pollution certificates are matched field by field with the board register and fingerprinted to catch copies. “Shree Ganesh Thermal” uploaded another company’s certificate with an edited expiry date: flagged as likely fake.', route: 'verify', intent: () => ({ verifyId: 'rg-2' }) },
    { title: 'That’s HEATBRIDGE', body: 'Discover where waste heat exists → identify who could use it → evaluate whether an exchange is feasible → help both businesses connect. Explore freely: switch demo accounts from the avatar menu.', route: 'sustainability' },
  ];

  if (step == null) return null;
  const s = STEPS[Math.min(step, STEPS.length - 1)];

  const goTo = (i: number) => {
    if (i < 0) return;
    if (i >= STEPS.length) { write(null); setStep(null); toast('Guided demo finished'); return; }
    write(i); setStep(i);
    const t = STEPS[i];
    if (state.currentUserId !== 'u-arjun') update((x) => ({ ...x, currentUserId: 'u-arjun' }));
    go(t.route, t.intent?.());
  };
  const connect = () => {
    const m = pair(); if (!m) return;
    const existing = state.connections.find((c) => c.fromFacilityId === 'f-ironvale' && c.toFacilityId === 'f-sunrise' && c.status !== 'rejected');
    if (existing) { go('messages', existing.conversationId ? { conversationId: existing.conversationId } : { awaitConnectionId: existing.id }); toast('A request to Sunrise Agro Foods already exists', 'info'); return; }
    const id = sendConnectionRequest(update, { fromUserId: 'u-arjun', fromFacilityId: 'f-ironvale', toFacilityId: 'f-sunrise', sourceId: m.sourceId, demandId: m.demandId, score: m.score, message: 'Hello Priya — HEATBRIDGE screened our reheating-furnace exhaust against your cooking & pasteurisation demand at 92/100 (preliminary). Would your team be open to sharing an hourly load profile?' });
    maybeAutoAccept(update, state, id, 'f-sunrise');
    toast('Connection request sent to Sunrise Agro Foods');
    go('messages', { awaitConnectionId: id });
  };

  if (min) return (
    <button onClick={() => setMin(false)} className="fixed z-[55] bottom-4 left-4 flex items-center gap-2 h-10 px-4 rounded-full bg-cool-400 text-ink-950 text-sm font-semibold shadow-xl cursor-pointer"><LuPlay /> Demo step {step + 1}/{STEPS.length}</button>
  );
  return (
    <div className="fixed z-[55] bottom-3 left-3 right-3 sm:right-auto sm:w-[380px] panel !bg-ink-800/95 backdrop-blur shadow-2xl border-cool-400/40 rise">
      <div className="h-1 rounded-t-[14px] bg-ink-700 overflow-hidden"><div className="h-full bg-gradient-to-r from-ember-500 to-cool-400 transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[10px] uppercase tracking-[.16em] text-cool-300 font-semibold">Guided demo · {step + 1}/{STEPS.length}</div>
          <div className="flex gap-1 -mt-1 -mr-1">
            <button onClick={() => setMin(true)} className="p-1.5 text-slate-400 hover:text-white cursor-pointer" aria-label="Minimise"><LuMinimize2 size={14} /></button>
            <button onClick={() => { write(null); setStep(null); }} className="p-1.5 text-slate-400 hover:text-white cursor-pointer" aria-label="Exit tour"><LuX size={15} /></button>
          </div>
        </div>
        <h4 className="font-display text-white font-semibold mt-1">{s.title}</h4>
        <p className="text-[13px] text-slate-300 mt-1.5 leading-relaxed">{s.body}</p>
        <div className="flex items-center gap-2 mt-4">
          <Button size="sm" variant="ghost" onClick={() => goTo(step - 1)} disabled={step === 0}><LuArrowLeft /> Back</Button>
          {s.action === 'connect' && <Button size="sm" variant="cool" onClick={connect}><LuSend /> Send request</Button>}
          <Button size="sm" variant="primary" className="ml-auto" onClick={() => goTo(step + 1)}>{step === STEPS.length - 1 ? 'Finish' : 'Next'} <LuArrowRight /></Button>
        </div>
        {step === 0 && <button onClick={() => goTo(0)} className="mt-2 text-[11px] text-slate-500 hover:text-slate-300 cursor-pointer">Open this step’s page</button>}
      </div>
    </div>
  );
}
