import { DESIGNATIONS } from '../lib/formOptions';
import { decodeGstin, lookupConsent, sameHolder, RECOGNISED_LABS } from '../lib/verification';
import { useState, type FormEvent, type ReactNode } from 'react';
import { LuArrowLeft, LuFactory, LuFlame, LuArrowRightLeft, LuMicroscope, LuCheck, LuMail, LuLock, LuEye, LuEyeOff, LuBuilding2, LuShieldCheck, LuUpload, LuFileCheck, LuUsers } from 'react-icons/lu';
import { useApp, roleLabel } from '../lib/store';
import { Button, ChoiceInput, Field, Logo, Notice } from '../components/ui';
import { NetworkMap } from '../components/NetworkMap';
import type { Facility, Industry, OrgType, PollutionDoc, Role, User } from '../types';
import { uid } from '../lib/util';

function Shell({ children, side }: { children: ReactNode; side?: ReactNode }) {
  const { go } = useApp();
  return (
    <div className="min-h-full grid lg:grid-cols-[1fr_480px] xl:grid-cols-[1fr_520px]">
      <div className="hidden lg:flex flex-col justify-between p-10 relative overflow-hidden border-r border-ink-800 bg-ink-900">
        <div className="absolute inset-0 grid-bg opacity-50" />
        <div className="absolute -bottom-32 -left-32 w-[520px] h-[520px] rounded-full bg-ember-500/10 blur-3xl" />
        <button onClick={() => go('home')} className="relative flex items-center gap-2.5 cursor-pointer w-fit"><Logo /><span className="font-display font-bold text-white">HEATBRIDGE</span></button>
        <div className="relative">{side ?? (
          <>
            <h2 className="font-display text-4xl font-semibold text-white leading-tight max-w-md">Every plant is someone's neighbour.</h2>
            <p className="text-slate-400 mt-3 max-w-md">Register what you vent or what you burn. HEATBRIDGE screens every pairing in your region and explains the result.</p>
          </>)}
        </div>
        <p className="relative text-xs text-slate-500">Demo MVP · simulated authentication stored in this browser only.</p>
      </div>
      <div className="flex flex-col p-5 sm:p-10 overflow-y-auto">
        <button onClick={() => go('home')} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white cursor-pointer w-fit mb-8"><LuArrowLeft /> Back to site</button>
        <div className="w-full max-w-md mx-auto my-auto">{children}</div>
      </div>
    </div>
  );
}

const DEMO_ICONS: Record<Role, ReactNode> = { supplier: <LuFlame />, consumer: <LuFactory />, both: <LuArrowRightLeft />, analyst: <LuMicroscope /> };

export function DemoAccounts({ onPick }: { onPick: (u: User) => void }) {
  const { state } = useApp();
  return (
    <div className="grid gap-2">
      {state.users.filter((u) => u.demo && !u.teamOnly).map((u) => {
        const f = state.facilities.find((x) => x.id === u.facilityId);
        return (
          <button key={u.id} onClick={() => onPick(u)} className="flex items-center gap-3 text-left p-3 rounded-xl border border-ink-600/70 bg-ink-900 hover:border-heat-500/50 hover:bg-ink-800 transition cursor-pointer">
            <span className={`w-9 h-9 rounded-lg grid place-items-center ${u.role === 'consumer' ? 'bg-cool-400/15 text-cool-300' : u.role === 'analyst' ? 'bg-violet-500/15 text-violet-300' : 'bg-heat-500/15 text-heat-300'}`}>{DEMO_ICONS[u.role]}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-white font-medium truncate">{u.name}</span>
              <span className="block text-xs text-slate-400 truncate">{roleLabel[u.role]} · {f?.name ?? 'Independent'}</span>
            </span>
            <span className="text-[10px] text-slate-500">fictional</span>
          </button>
        );
      })}
    </div>
  );
}

export function Login() {
  const { state, update, go, toast } = useApp();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const signIn = (u: User) => { update((s) => ({ ...s, currentUserId: u.id })); toast(`Welcome back, ${u.name.split(' ')[0]}`); go('overview'); };
  const submit = (e: FormEvent) => {
    e.preventDefault(); setErr('');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.');
    if (!pw) return setErr('Enter your password.');
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      const u = state.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
      if (u?.status === 'invited') return setErr('This invitation has not been accepted yet. Ask your organisation admin to resend it.');
      if (u && u.password === pw && u.status === 'pending') { const fac = state.facilities.find((x) => x.id === u.facilityId); return setErr(`Your request to join ${fac?.name ?? 'your company'} is waiting for approval from the company admin.`); }
      if (u && u.password === pw && u.status === 'rejected') return setErr('Your join request was declined by the company admin.');
      if (!u || u.password !== pw) return setErr('Email or password is incorrect. Demo accounts use the password “demo1234”.');
      signIn(u);
    }, 500);
  };
  return (
    <Shell>
      <h1 className="font-display text-3xl font-semibold text-white">Log in</h1>
      <p className="text-sm text-slate-400 mt-1.5">New here? <button className="text-heat-300 hover:underline cursor-pointer" onClick={() => go('signup')}>Register your company or join it</button></p>
      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        <Field label="Work email"><div className="relative"><LuMail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input className="input !pl-9" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></div></Field>
        <Field label="Password"><div className="relative"><LuLock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input className="input !pl-9 !pr-10" type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer" aria-label="Toggle password visibility">{show ? <LuEyeOff /> : <LuEye />}</button></div></Field>
        {err && <p className="text-sm text-red-400">{err}</p>}
        <div className="flex justify-end"><button type="button" className="text-xs text-slate-400 hover:text-white cursor-pointer" onClick={() => go('forgot')}>Forgot password?</button></div>
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? 'Signing in…' : 'Log in'}</Button>
      </form>
      <div className="flex items-center gap-3 my-7 text-xs text-slate-500"><span className="h-px flex-1 bg-ink-700" />or use a demo account<span className="h-px flex-1 bg-ink-700" /></div>
      <DemoAccounts onPick={signIn} />
    </Shell>
  );
}

export function Forgot() {
  const { state, update, go, toast } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent] = useState(() => String(Math.floor(100000 + Math.random() * 900000)));
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  return (
    <Shell>
      <h1 className="font-display text-3xl font-semibold text-white">Reset password</h1>
      {step === 1 && (
        <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); setErr(''); if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email.'); setStep(2); }} noValidate>
          <p className="text-sm text-slate-400">Enter your account email and we'll send a 6-digit reset code.</p>
          <Field label="Email" error={err}><input className={`input ${err ? 'invalid' : ''}`} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></Field>
          <Button type="submit" variant="primary" className="w-full">Send reset code</Button>
        </form>
      )}
      {step === 2 && (
        <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); setErr(''); if (code !== sent) return setErr('Code does not match.'); if (pw.length < 8) return setErr('Password must be at least 8 characters.'); setStep(3); }} noValidate>
          <Notice tone="violet">No email is actually sent in this demo. If an account exists for <b>{email}</b>, the simulated code is <span className="font-mono text-white">{sent}</span>.</Notice>
          <Field label="6-digit code"><input className="input font-mono tracking-widest" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
          <Field label="New password" hint="At least 8 characters"><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          {err && <p className="text-sm text-red-400">{err}</p>}
          <Button type="submit" variant="primary" className="w-full">Set new password</Button>
        </form>
      )}
      {step === 3 && (
        <div className="mt-6 space-y-4">
          <Notice tone="cool" icon={<LuCheck />}>Password updated{state.users.some((u) => u.email === email.toLowerCase()) ? '' : ' (no account matched that email, so nothing changed)'}.</Notice>
          <Button variant="primary" className="w-full" onClick={() => {
            update((s) => ({ ...s, users: s.users.map((u) => (u.email === email.toLowerCase() ? { ...u, password: pw } : u)) }));
            toast('You can now log in with your new password'); go('login');
          }}>Back to log in</Button>
        </div>
      )}
      <button className="mt-6 text-sm text-slate-400 hover:text-white cursor-pointer" onClick={() => go('login')}>← Back to log in</button>
    </Shell>
  );
}

const ROLES: { id: Role; title: string; body: string }[] = [
  { id: 'supplier', title: 'Heat Supplier', body: 'We vent exhaust gas, cooling water or other waste heat.' },
  { id: 'consumer', title: 'Heat Consumer', body: 'We burn fuel or use electricity to make process heat or hot water.' },
  { id: 'both', title: 'Both', body: 'We vent heat in one process and buy it in another.' },
  { id: 'analyst', title: 'Industry / Research Analyst', body: 'We study regional industrial energy opportunities.' },
];
const INDUSTRIES: Industry[] = ['Steel', 'Cement', 'Chemical', 'Food Processing', 'Textile', 'Paper', 'Dairy', 'Pharmaceutical', 'Hospital', 'Hotel', 'Residential', 'Institutional', 'Other'];
const ORG_TYPES: { id: OrgType; title: string; body: string }[] = [
  { id: 'industrial', title: 'Industrial facility', body: 'Factory, plant or industrial unit with a factory licence' },
  { id: 'building', title: 'Building or campus', body: 'Hospital, hotel, township, commercial or institutional campus' },
  { id: 'institution', title: 'Research / analyst organisation', body: 'University, consultancy, industries association or agency' },
];
// Free webmail domains are not accepted: the representative must use an official organisation address.
const FREE_MAIL = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'live.com', 'rediffmail.com', 'icloud.com', 'proton.me', 'protonmail.com', 'aol.com', 'zoho.com', 'gmx.com', 'yandex.com', 'mail.com'];
export const GSTIN_RE = /^(0[1-9]|[1-3][0-9]|9[79])[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const MAX_MB = 5;
/** SHA-256 fingerprint of an uploaded file, computed in the browser (fallback hash if WebCrypto is unavailable). */
async function fingerprint(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  try { const h = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
  catch { const u = new Uint8Array(buf); let a = 2166136261 >>> 0; for (const b of u) a = Math.imul(a ^ b, 16777619) >>> 0; return (a.toString(16).padStart(8, '0') + u.length.toString(16)).padEnd(64, '0'); }
}
const todayISO = () => new Date().toISOString().slice(0, 10);
const SIGNATORIES = ['Director / Managing Director', 'Plant Head / Works Manager', 'Authorised signatory (board resolution)', 'Head of Facilities (buildings)', 'Head of Institution / Department'];
export const makeJoinCode = (name: string) => `${(name.replace(/[^A-Za-z]/g, '').toUpperCase() + 'XXXX').slice(0, 4)}-${Math.floor(1000 + Math.random() * 9000)}`;

function OrgSignup({ onJoin, onBack }: { onJoin: () => void; onBack: () => void }) {
  const { state, update, go, toast } = useApp();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({
    orgType: 'industrial' as OrgType, legalName: '', plantName: '', gstin: '', cin: '', licence: '', industry: 'Steel' as Industry, address: '', x: 30, y: 20,
    name: '', designation: '', signatory: '', email: '', phone: '', pw: '', pw2: '',
    role: '' as Role | '', docs: [] as string[], declare: false, otp: '',
    ctoNo: '', ctoIssued: '', ctoValid: '', ctoCat: '' as '' | PollutionDoc['category'], ctoCode: '',
    labName: '', labDate: '', labTemp: '', labFlow: '',
  });
  const [ctoFile, setCtoFile] = useState<{ name: string; sizeKB: number; mime: string; sha: string } | null>(null);
  const [labFile, setLabFile] = useState<{ name: string; sha: string } | null>(null);
  const [sentOtp] = useState(() => String(Math.floor(100000 + Math.random() * 900000)));
  const [errs, setErrs] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f, v: unknown) => setF((o) => ({ ...o, [k]: v }));
  const domain = f.email.split('@')[1]?.toLowerCase() ?? '';
  const isInst = f.orgType === 'institution';

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 1) {
      if (f.legalName.trim().length < 3) e.legalName = 'Enter the registered legal name.';
      if (!isInst && f.plantName.trim().length < 2) e.plantName = 'Enter the plant / building name.';
      if (!GSTIN_RE.test(f.gstin.trim().toUpperCase())) e.gstin = 'Enter a valid 15-character GSTIN (e.g. 21AAACX1234X1ZY).';
      else if (!decodeGstin(f.gstin).checksum) e.gstin = `The GSTIN check digit is wrong (should end in “${decodeGstin(f.gstin).expected}”) — please re-check the number on your GST certificate.`;
      else if (state.facilities.some((x) => x.org?.gstin === f.gstin.trim().toUpperCase())) e.gstin = 'This GSTIN is already registered. Ask your organisation admin to invite you.';
      if (!isInst && f.licence.trim().length < 4) e.licence = f.orgType === 'industrial' ? 'Factory licence number is required.' : 'Occupancy / building licence number is required.';
      if (!isInst && !f.address.trim()) e.address = 'Enter the site address.';
    }
    if (s === 2) {
      if (f.name.trim().length < 2) e.name = 'Enter the representative’s full name.';
      if (f.designation.trim().length < 2) e.designation = 'Enter a designation.';
      if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email.';
      else if (FREE_MAIL.includes(domain)) e.email = 'Use your official organisation email — personal webmail (e.g. gmail.com) is not accepted.';
      else if (state.users.some((u) => u.email === f.email.trim().toLowerCase())) e.email = 'An account with this email already exists.';
      else if (state.facilities.some((x) => x.org?.domain === domain)) e.email = `@${domain} is already registered by your company. Employees join through “Join my company”.`;
      if (!f.signatory) e.signatory = 'Only an authorised signatory can register a company.';
      if (!/^[+\d][\d\s-]{9,}$/.test(f.phone.trim())) e.phone = 'Enter a valid phone number.';
      if (f.pw.length < 8 || !/\d/.test(f.pw) || !/[A-Za-z]/.test(f.pw)) e.pw = 'At least 8 characters with letters and a number.';
      if (f.pw !== f.pw2) e.pw2 = 'Passwords do not match.';
    }
    if (s === 3) {
      if (!f.role) e.role = 'Choose how your organisation will use HEATBRIDGE.';
      if (f.docs.length < 1) e.docs = 'Upload at least the GST certificate or an authorisation letter.';
      if (f.orgType === 'industrial') {
        const fileUsed = (sha: string) => state.facilities.find((x) => x.org?.pollutionDoc?.sha256 === sha || x.org?.pollutionDoc?.stack?.sha256 === sha)?.name ?? state.registrations.find((r) => r.pollutionDoc?.sha256 === sha || r.pollutionDoc?.stack?.sha256 === sha)?.legalName.replace(' (fictional)', '');
        if (!ctoFile) e.ctoFile = 'Upload your pollution-board consent to operate (CTO) — required for industrial plants.';
        else if (fileUsed(ctoFile.sha)) e.ctoFile = `This exact file has already been submitted by ${fileUsed(ctoFile.sha)}. Upload your own consent certificate.`;
        if (f.ctoNo.trim().length < 6) e.ctoNo = 'Enter the consent number exactly as printed on the certificate.';
        else { const reg = lookupConsent(state, f.ctoNo); if (reg && !sameHolder(reg.holder, f.legalName)) e.ctoNo = 'This consent number is registered to a different company. Check the number on your certificate.'; }
        if (!f.ctoIssued || f.ctoIssued > todayISO()) e.ctoIssued = 'Enter the issue date (not in the future).';
        if (!f.ctoValid) e.ctoValid = 'Enter the validity date.';
        else if (f.ctoIssued && f.ctoValid <= f.ctoIssued) e.ctoValid = 'Validity must be after the issue date.';
        else if (f.ctoValid < todayISO()) e.ctoValid = 'This consent has expired — upload the renewed consent or the board’s renewal acknowledgement.';
        if (!f.ctoCat) e.ctoCat = 'Choose the category on the certificate.';
        if (f.ctoCode.trim().length < 6) e.ctoCode = 'Enter the verification code printed under the QR code.';
        if (labFile) {
          if (fileUsed(labFile.sha)) e.labFile = `This stack report has already been submitted by ${fileUsed(labFile.sha)}.`;
          if (!f.labName.trim()) e.labName = 'Name the laboratory that did the test.';
          if (!f.labDate || f.labDate > todayISO()) e.labDate = 'Enter the test date (not in the future).';
        }
      }
      if (!f.declare) e.declare = 'Please confirm the declaration.';
    }
    if (s === 4 && f.otp !== sentOtp) e.otp = 'The code does not match.';
    setErrs(e); return Object.keys(e).length === 0;
  };
  const next = () => { if (validate(step)) setStep(step + 1); };
  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const ok: string[] = []; let bad = '';
    for (const file of Array.from(files)) {
      if (!/\.(pdf|png|jpe?g)$/i.test(file.name)) bad = `${file.name}: only PDF, PNG or JPG`;
      else if (file.size > MAX_MB * 1024 * 1024) bad = `${file.name}: larger than ${MAX_MB} MB`;
      else ok.push(file.name);
    }
    if (bad) setErrs((e) => ({ ...e, docs: bad }));
    set('docs', [...new Set([...f.docs, ...ok])]);
  };
  const finish = () => {
    if (!validate(4)) return;
    const userId = uid('u');
    const facility: Facility | null = isInst ? null : {
      id: uid('f'), name: f.plantName.trim(), industry: f.industry, x: f.x, y: f.y, address: f.address.trim(), verification: 'self-reported',
      description: '', contactName: f.name.trim(), contactEmail: f.email.trim().toLowerCase(), contactPhone: f.phone, ownerUserId: userId,
      org: { type: f.orgType, legalName: f.legalName.trim(), gstin: f.gstin.trim().toUpperCase(), cin: f.cin.trim(), licence: f.licence.trim(), docs: f.docs, kyc: 'pending', submittedAt: new Date().toISOString(), domain, joinCode: makeJoinCode(f.plantName || f.legalName), signatory: f.signatory,
        pollutionDoc: f.orgType === 'industrial' && ctoFile ? { fileName: ctoFile.name, sizeKB: ctoFile.sizeKB, mime: ctoFile.mime, sha256: ctoFile.sha, ctoNumber: f.ctoNo.trim().toUpperCase(), holderName: f.legalName.trim(), validUntil: f.ctoValid, issuedOn: f.ctoIssued, category: f.ctoCat || 'Red', verificationCode: f.ctoCode.trim().toUpperCase(),
          stack: labFile ? { fileName: labFile.name, sha256: labFile.sha, lab: f.labName.trim(), reportDate: f.labDate, stackId: 'S-1', attachedTo: '', tempC: f.labTemp ? Number(f.labTemp) : null, flowNm3h: f.labFlow ? Number(f.labFlow.replace(/,/g, '')) : null } : null, uploadedAt: new Date().toISOString() } : null },
    };
    const user: User = { id: userId, name: f.name.trim(), email: f.email.trim().toLowerCase(), password: f.pw, role: f.role as Role, title: f.designation.trim(), phone: f.phone, facilityId: facility?.id ?? null, orgRole: 'admin', status: 'active', notifyPrefs: { matches: true, messages: true, hotspots: true, billing: true } };
    update((s) => ({
      ...s, users: [...s.users, user], facilities: facility ? [...s.facilities, facility] : s.facilities, currentUserId: userId,
      subscriptions: [...s.subscriptions, { userId, plan: 'free', cycle: 'monthly', status: 'trial', renewsOn: null, addOns: [] }],
      notifications: [
        { id: uid('n'), userId, kind: 'system', title: 'Organisation verification submitted', body: `${f.legalName.trim()} — GSTIN ${f.gstin.toUpperCase()} is under review (simulated). You can register streams meanwhile; they show as self-reported.`, route: 'settings', createdAt: new Date().toISOString(), read: false },
        { id: uid('n'), userId, kind: 'system', title: 'Welcome to HEATBRIDGE', body: f.role === 'consumer' ? 'Register your heat demand to start matching.' : f.role === 'analyst' ? 'Open Satellite Intelligence to explore the region.' : 'Register your first heat source to start matching.', route: f.role === 'consumer' ? 'consumers' : f.role === 'analyst' ? 'satellite' : 'sources', createdAt: new Date().toISOString(), read: false },
        ...s.notifications],
    }));
    toast('Company registered — share the company access code (Settings → Team) with your employees');
    go(f.role === 'consumer' ? 'consumers' : f.role === 'analyst' ? 'satellite' : 'sources', { register: f.role !== 'analyst' });
  };
  const fld = (k: string) => `input ${errs[k] ? 'invalid' : ''}`;
  const TITLES = ['Your organisation', 'Authorised representative', 'Role & documents', 'Verify your email'];

  return (
    <Shell side={<>
      <h2 className="font-display text-4xl font-semibold text-white leading-tight max-w-md">Organisation accounts, not personal ones.</h2>
      <p className="text-slate-400 mt-3 max-w-md">Heat exchanges are contracts between companies. HEATBRIDGE registers the organisation with its GSTIN and licence, an authorised representative signs up on its behalf, and colleagues join by invitation.</p>
      <ul className="mt-6 space-y-2.5 text-sm text-slate-300 max-w-md">
        {['Official email domain required', 'GSTIN & factory-licence checks', 'Documents reviewed before the “Verified” badge', 'Admin invites engineers and viewers'].map((x) => <li key={x} className="flex items-center gap-2"><LuShieldCheck className="text-cool-300" />{x}</li>)}
      </ul>
    </>}>
      <div className="flex items-center gap-2 mb-6">{[1, 2, 3, 4].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-gradient-to-r from-ember-500 to-heat-400' : 'bg-ink-700'}`} />)}</div>
      <h1 className="font-display text-3xl font-semibold text-white">{TITLES[step - 1]}</h1>
      <p className="text-sm text-slate-400 mt-1.5">Company registration · step {step} of 4 · <button className="text-heat-300 hover:underline cursor-pointer" onClick={step === 1 ? onBack : () => setStep(step - 1)}>Back</button> · Employee? <button className="text-cool-300 hover:underline cursor-pointer" onClick={onJoin}>Join your company</button></p>
      <div className="mt-6 space-y-4">
        {step === 1 && <>
          <div className="grid gap-2" role="radiogroup" aria-label="Organisation type">
            {ORG_TYPES.map((o) => (
              <button key={o.id} role="radio" aria-checked={f.orgType === o.id} onClick={() => { set('orgType', o.id); if (o.id === 'building' && !['Hospital', 'Hotel', 'Residential', 'Institutional'].includes(f.industry)) set('industry', 'Hospital'); if (o.id === 'industrial' && ['Hospital', 'Hotel', 'Residential', 'Institutional'].includes(f.industry)) set('industry', 'Steel'); }}
                className={`flex items-start gap-3 text-left p-3 rounded-xl border transition cursor-pointer ${f.orgType === o.id ? 'border-heat-500 bg-heat-500/[.07]' : 'border-ink-600/70 bg-ink-900 hover:border-ink-500'}`}>
                <span className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${f.orgType === o.id ? 'bg-heat-500 text-ink-950' : 'bg-ink-700 text-slate-300'}`}>{o.id === 'industrial' ? <LuFactory /> : o.id === 'building' ? <LuBuilding2 /> : <LuMicroscope />}</span>
                <span><span className="block text-white text-sm font-medium">{o.title}</span><span className="block text-xs text-slate-400">{o.body}</span></span>
              </button>))}
          </div>
          <Field label="Registered legal name" required error={errs.legalName}><input className={fld('legalName')} value={f.legalName} onChange={(e) => set('legalName', e.target.value)} placeholder="e.g. Ironvale Steel Works Pvt Ltd" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="GSTIN" required error={errs.gstin} className="col-span-2 sm:col-span-1"><input className={`${fld('gstin')} font-mono uppercase`} maxLength={15} value={f.gstin} onChange={(e) => set('gstin', e.target.value.toUpperCase())} placeholder="21AAACX1234X1ZY" /></Field>
            <Field label="CIN / Udyam no." hint="Optional" className="col-span-2 sm:col-span-1"><input className="input font-mono" value={f.cin} onChange={(e) => set('cin', e.target.value)} /></Field>
          </div>
          {!isInst && <>
            <div className="grid grid-cols-2 gap-3">
              <Field label={f.orgType === 'industrial' ? 'Plant name' : 'Building / campus name'} required error={errs.plantName} className="col-span-2 sm:col-span-1"><input className={fld('plantName')} value={f.plantName} onChange={(e) => set('plantName', e.target.value)} /></Field>
              <Field label={f.orgType === 'industrial' ? 'Factory licence no.' : 'Occupancy / building licence no.'} required error={errs.licence} className="col-span-2 sm:col-span-1"><input className={`${fld('licence')} font-mono`} value={f.licence} onChange={(e) => set('licence', e.target.value)} /></Field>
            </div>
            <Field label="Sector"><select className="input" value={f.industry} onChange={(e) => set('industry', e.target.value)}>{INDUSTRIES.filter((i) => f.orgType === 'building' ? ['Hospital', 'Hotel', 'Residential', 'Institutional', 'Other'].includes(i) : !['Hospital', 'Hotel', 'Residential', 'Institutional'].includes(i)).map((i) => <option key={i}>{i}</option>)}</select></Field>
            <Field label="Site address" required error={errs.address}><input className={fld('address')} value={f.address} onChange={(e) => set('address', e.target.value)} placeholder="Plot / estate / town" /></Field>
            <div>
              <span className="block text-xs font-medium text-slate-300 mb-1.5">Site location — click the demo-region map <span className="text-slate-500 font-normal">({f.x} km E, {f.y} km N)</span></span>
              <NetworkMap compact height={170} facilities={state.facilities} sources={state.sources} demands={state.demands} hotspots={[]} clusters={state.clusters} matches={[]} onPick={(x, y) => { set('x', x); set('y', y); }} pickPoint={{ x: f.x, y: f.y }} />
            </div>
          </>}
          <Button variant="primary" className="w-full" onClick={next}>Continue</Button>
        </>}
        {step === 2 && <>
          <Notice tone="cool">The representative must be authorised to act for <b>{f.legalName || 'the organisation'}</b>. They become the organisation admin and can invite colleagues later.</Notice>
          <Field label="Full name" required error={errs.name}><input className={fld('name')} value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Designation" required error={errs.designation}><ChoiceInput ariaLabel="Designation" invalid={!!errs.designation} options={DESIGNATIONS} value={f.designation} onChange={(v) => set('designation', v)} otherPlaceholder="Your job title" /></Field>
          <Field label="Your authority to register the company" required error={errs.signatory}>
            <select className={fld('signatory')} value={f.signatory} onChange={(e) => set('signatory', e.target.value)}>
              <option value="">Select…</option>{SIGNATORIES.map((x) => <option key={x}>{x}</option>)}
            </select>
          </Field>
          {errs.email?.includes('already registered') && <Button size="sm" variant="cool" onClick={onJoin}>Join my company instead</Button>}
          <Field label="Official email" required error={errs.email} hint="Must be on your organisation's domain"><input className={fld('email')} type="email" value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="name@yourcompany.com" /></Field>
          <Field label="Phone" required error={errs.phone}><input className={fld('phone')} value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 …" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Password" required error={errs.pw}><input className={fld('pw')} type="password" value={f.pw} onChange={(e) => set('pw', e.target.value)} /></Field>
            <Field label="Confirm" required error={errs.pw2}><input className={fld('pw2')} type="password" value={f.pw2} onChange={(e) => set('pw2', e.target.value)} /></Field>
          </div>
          <div className="flex gap-2"><Button onClick={() => setStep(1)}>Back</Button><Button variant="primary" className="flex-1" onClick={next}>Continue</Button></div>
        </>}
        {step === 3 && <>
          <div className="grid gap-2" role="radiogroup" aria-label="Platform role">
            {ROLES.filter((r) => (isInst ? r.id === 'analyst' : r.id !== 'analyst')).map((r) => (
              <button key={r.id} role="radio" aria-checked={f.role === r.id} onClick={() => set('role', r.id)} className={`flex items-start gap-3 text-left p-3 rounded-xl border transition cursor-pointer ${f.role === r.id ? 'border-heat-500 bg-heat-500/[.07]' : 'border-ink-600/70 bg-ink-900 hover:border-ink-500'}`}>
                <span className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${f.role === r.id ? 'bg-heat-500 text-ink-950' : 'bg-ink-700 text-slate-300'}`}>{DEMO_ICONS[r.id]}</span>
                <span><span className="block text-white font-medium text-sm">{r.title}</span><span className="block text-xs text-slate-400">{r.body}</span></span>
              </button>))}
          </div>
          {errs.role && <p className="text-sm text-red-400">{errs.role}</p>}
          <Field label="Verification documents" required error={errs.docs} hint={`GST certificate and an authorisation letter on company letterhead · PDF/PNG/JPG · max ${MAX_MB} MB each`}>
            <label className={`flex flex-col items-center justify-center gap-1.5 p-5 rounded-xl border border-dashed cursor-pointer ${errs.docs ? 'border-red-500' : 'border-ink-500 hover:border-heat-500/60'} bg-ink-900`}>
              <LuUpload className="text-slate-400" size={20} /><span className="text-sm text-slate-300">Choose files</span>
              <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => onFiles(e.target.files)} />
            </label>
          </Field>
          {f.docs.length > 0 && <ul className="space-y-1.5">{f.docs.map((d) => <li key={d} className="flex items-center justify-between gap-2 text-xs rounded-lg bg-ink-900 border border-ink-700 px-3 py-2"><span className="flex items-center gap-2 text-slate-200 truncate"><LuFileCheck className="text-emerald-400 shrink-0" />{d}</span><button className="text-slate-500 hover:text-red-300 cursor-pointer" onClick={() => set('docs', f.docs.filter((x) => x !== d))} aria-label={`Remove ${d}`}>Remove</button></li>)}</ul>}
          <button type="button" className="text-xs text-cool-300 hover:underline cursor-pointer" onClick={() => set('docs', [...new Set([...f.docs, 'GST certificate (sample).pdf', 'Authorisation letter (sample).pdf'])])}>Demo: attach sample documents</button>
          {f.orgType === 'industrial' && <PollutionUpload f={f} set={set} errs={errs} ctoFile={ctoFile} setCtoFile={setCtoFile} labFile={labFile} setLabFile={setLabFile} legalName={f.legalName} />}
          <label className="flex items-start gap-2.5 text-sm text-slate-300 cursor-pointer">
            <input type="checkbox" className="mt-1 accent-amber-500" checked={f.declare} onChange={(e) => set('declare', e.target.checked)} />
            I declare that I am authorised to register {f.legalName || 'this organisation'} and that the information provided is accurate. (Demo: files stay in this browser and no real verification takes place.)
          </label>
          {errs.declare && <p className="text-sm text-red-400 -mt-2">{errs.declare}</p>}
          <div className="flex gap-2"><Button onClick={() => setStep(2)}>Back</Button><Button variant="primary" className="flex-1" onClick={next}>Continue</Button></div>
        </>}
        {step === 4 && <>
          <Notice tone="violet">A 6-digit code would be emailed to <b>{f.email}</b>. No email is sent in this demo — the simulated code is <span className="font-mono text-white">{sentOtp}</span>.</Notice>
          <Field label="Verification code" required error={errs.otp}><input className={`${fld('otp')} font-mono tracking-[.4em] text-lg`} inputMode="numeric" maxLength={6} value={f.otp} onChange={(e) => set('otp', e.target.value.replace(/\D/g, ''))} /></Field>
          <div className="rounded-xl bg-ink-900 border border-ink-700 p-4 text-sm space-y-1.5">
            <div className="text-xs uppercase tracking-wider text-slate-500 mb-1">Summary</div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Organisation</span><span className="text-white text-right">{f.legalName}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">GSTIN</span><span className="text-white font-mono">{f.gstin}</span></div>
            {!isInst && <div className="flex justify-between gap-3"><span className="text-slate-400">Site</span><span className="text-white text-right">{f.plantName}</span></div>}
            <div className="flex justify-between gap-3"><span className="text-slate-400">Admin</span><span className="text-white text-right">{f.name} · {f.designation}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Authority</span><span className="text-white text-right">{f.signatory}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Employee domain</span><span className="text-white font-mono">@{domain}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Role</span><span className="text-white">{f.role && ROLES.find((r) => r.id === f.role)?.title}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Documents</span><span className="text-white">{f.docs.length} file(s)</span></div>
            {f.orgType === 'industrial' && <div className="flex justify-between gap-3"><span className="text-slate-400">Pollution consent</span><span className="text-white text-right font-mono">{f.ctoNo || '—'}{labFile ? ' + stack report' : ''}</span></div>}
          </div>
          <div className="flex gap-2"><Button onClick={() => setStep(3)}>Back</Button><Button variant="primary" className="flex-1" onClick={finish}>Verify &amp; create organisation account</Button></div>
        </>}
      </div>
    </Shell>
  );
}

export function Signup() {
  const { go } = useApp();
  const [mode, setMode] = useState<'choose' | 'org' | 'join'>('choose');
  if (mode === 'org') return <OrgSignup onJoin={() => setMode('join')} onBack={() => setMode('choose')} />;
  if (mode === 'join') return <JoinCompany onRegister={() => setMode('org')} onBack={() => setMode('choose')} />;
  return (
    <Shell>
      <h1 className="font-display text-3xl font-semibold text-white">Get started</h1>
      <p className="text-sm text-slate-400 mt-1.5">HEATBRIDGE accounts belong to companies, not individuals. Already have an account? <button className="text-heat-300 hover:underline cursor-pointer" onClick={() => go('login')}>Log in</button></p>
      <div className="mt-7 grid gap-3">
        <button onClick={() => setMode('org')} className="text-left p-5 rounded-2xl border border-ink-600/70 bg-ink-900 hover:border-heat-500/60 transition cursor-pointer group">
          <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl grid place-items-center bg-heat-500/15 text-heat-300"><LuBuilding2 /></span><span className="text-white font-medium">Register my company</span></div>
          <p className="text-sm text-slate-400 mt-2.5">For the <b className="text-slate-200">authorised signatory only</b> — a director, plant head or person authorised by board resolution. Requires GSTIN, licence and documents. You become the company admin.</p>
        </button>
        <button onClick={() => setMode('join')} className="text-left p-5 rounded-2xl border border-ink-600/70 bg-ink-900 hover:border-cool-400/60 transition cursor-pointer group">
          <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-xl grid place-items-center bg-cool-400/15 text-cool-300"><LuUsers /></span><span className="text-white font-medium">Join my company</span></div>
          <p className="text-sm text-slate-400 mt-2.5">For <b className="text-slate-200">employees</b>. Sign up with your work email, select your company and enter the <b className="text-slate-200">company access code</b> from your admin. The admin approves your request.</p>
        </button>
      </div>
      <Notice tone="cool" className="mt-5">One company = one verified organisation account. Employees can’t register the same company again — they join it, and the admin controls who gets access.</Notice>
    </Shell>
  );
}

function JoinCompany({ onRegister, onBack }: { onRegister: () => void; onBack: () => void }) {
  const { state, update, go, toast } = useApp();
  const companies = state.facilities.filter((x) => x.org);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [f, setF] = useState({ email: '', companyId: '', code: '', name: '', designation: '', employeeId: '', reqRole: 'engineer' as 'engineer' | 'viewer', pw: '', pw2: '' });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [requestId, setRequestId] = useState<string | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((o) => ({ ...o, [k]: v }));
  const domain = f.email.split('@')[1]?.toLowerCase() ?? '';
  const detected = companies.find((c) => c.org!.domain === domain);
  const company = companies.find((c) => c.id === f.companyId) ?? null;
  const admins = company ? state.users.filter((u) => u.facilityId === company.id && u.orgRole === 'admin' && u.status !== 'pending') : [];
  const fld = (k: string) => `input ${errs[k] ? 'invalid' : ''}`;

  const step1 = () => {
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter your work email.';
    else if (FREE_MAIL.includes(domain)) e.email = 'Use your company email — personal webmail is not accepted.';
    else if (state.users.some((u) => u.email === f.email.trim().toLowerCase())) e.email = 'An account with this email already exists. Log in instead.';
    if (!f.companyId) e.companyId = 'Select your company.';
    else if (company && company.org!.domain !== domain) e.companyId = `${company.name} only accepts @${company.org!.domain} email addresses.`;
    setErrs(e); if (!Object.keys(e).length) setStep(2);
  };
  const step2 = () => {
    const e: Record<string, string> = {};
    if (f.code.trim().toUpperCase() !== company!.org!.joinCode) e.code = 'This access code is not valid for this company. Ask your company admin for the current code.';
    if (f.name.trim().length < 2) e.name = 'Enter your full name.';
    if (f.designation.trim().length < 2) e.designation = 'Enter your designation.';
    if (f.pw.length < 8 || !/\d/.test(f.pw) || !/[A-Za-z]/.test(f.pw)) e.pw = 'At least 8 characters with letters and a number.';
    if (f.pw !== f.pw2) e.pw2 = 'Passwords do not match.';
    setErrs(e); if (Object.keys(e).length) return;
    const owner = state.users.find((u) => u.facilityId === company!.id && u.orgRole === 'admin');
    const id = uid('u');
    const now = new Date().toISOString();
    update((s) => ({
      ...s,
      users: [...s.users, { id, name: f.name.trim(), email: f.email.trim().toLowerCase(), password: f.pw, role: owner?.role ?? 'supplier', title: f.designation.trim(), phone: '', facilityId: company!.id, orgRole: f.reqRole, status: 'pending', teamOnly: true, demo: owner?.demo, employeeId: f.employeeId.trim(), requestedAt: now, notifyPrefs: { matches: true, messages: true, hotspots: true, billing: false } }],
      notifications: [...admins.map((a) => ({ id: uid('n'), userId: a.id, kind: 'connection' as const, title: 'Employee join request', body: `${f.name.trim()} (${f.email.trim().toLowerCase()}) wants to join ${company!.name}. Approve in Profile & Settings → Team.`, route: 'settings', createdAt: now, read: false })), ...s.notifications],
    }));
    setRequestId(id); setStep(3);
  };
  const demoFill = () => { const c = companies.find((x) => x.id === 'f-ironvale'); if (!c) return; setF((o) => ({ ...o, email: o.email || 'ravi@ironvale.demo', companyId: c.id })); };

  return (
    <Shell side={<>
      <h2 className="font-display text-4xl font-semibold text-white leading-tight max-w-md">Join your company’s workspace.</h2>
      <p className="text-slate-400 mt-3 max-w-md">Your company was registered by its authorised signatory. You join with your work email and the company access code, and your admin decides your access level.</p>
      <ol className="mt-6 space-y-2.5 text-sm text-slate-300 max-w-md list-decimal pl-5">
        <li>Work email on the company’s domain</li><li>Select your company</li><li>Enter the access code from your admin</li><li>Admin approves → you can log in</li>
      </ol>
    </>}>
      <div className="flex items-center gap-2 mb-6">{[1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-gradient-to-r from-cool-500 to-cool-300' : 'bg-ink-700'}`} />)}</div>
      <h1 className="font-display text-3xl font-semibold text-white">{step === 1 ? 'Find your company' : step === 2 ? 'Your details' : 'Request sent'}</h1>
      {step < 3 && <p className="text-sm text-slate-400 mt-1.5">Employee signup · step {step} of 2 · <button className="text-heat-300 hover:underline cursor-pointer" onClick={step === 1 ? onBack : () => setStep(1)}>Back</button></p>}
      <div className="mt-6 space-y-4">
        {step === 1 && <>
          <Field label="Work email" required error={errs.email}><input className={fld('email')} type="email" value={f.email} placeholder="name@yourcompany.com"
            onChange={(e) => { const v = e.target.value; const d = v.split('@')[1]?.toLowerCase(); const hit = companies.find((c) => c.org!.domain === d); setF((o) => ({ ...o, email: v, companyId: hit ? hit.id : o.companyId })); }} /></Field>
          <Field label="Your company" required error={errs.companyId} hint={detected ? `Detected from @${domain}` : 'Only companies registered on HEATBRIDGE are listed'}>
            <select className={fld('companyId')} value={f.companyId} onChange={(e) => set('companyId', e.target.value)}>
              <option value="">Select your company…</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.org!.legalName} — {c.name} (@{c.org!.domain})</option>)}
            </select>
          </Field>
          {company && <div className="rounded-xl border border-ink-600/70 bg-ink-900 p-4 flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl grid place-items-center bg-ink-700 text-slate-200"><LuBuilding2 /></span>
            <div className="min-w-0 flex-1"><div className="text-white text-sm font-medium truncate">{company.org!.legalName}</div><div className="text-xs text-slate-400">GSTIN {company.org!.gstin.slice(0, 2)}•••••••••{company.org!.gstin.slice(-3)} · {company.industry}</div></div>
            <span className={`text-[11px] px-2 py-0.5 rounded-full border ${company.org!.kyc === 'verified' ? 'text-emerald-300 border-emerald-500/30' : 'text-amber-200 border-amber-500/30'}`}>{company.org!.kyc === 'verified' ? 'Verified' : 'Verification pending'}</span>
          </div>}
          {f.email.includes('@') && !detected && !FREE_MAIL.includes(domain) && domain && <Notice tone="amber">No company on HEATBRIDGE uses <b>@{domain}</b> yet. Ask your authorised signatory to <button className="underline cursor-pointer" onClick={onRegister}>register the company</button> first.</Notice>}
          <button type="button" className="text-xs text-cool-300 hover:underline cursor-pointer" onClick={demoFill}>Demo: join Ironvale Steel Works (fictional) as ravi@ironvale.demo</button>
          <Button variant="cool" className="w-full" onClick={step1}>Continue</Button>
        </>}
        {step === 2 && company && <>
          <Field label="Company access code" required error={errs.code} hint="Your company admin finds this in Profile & Settings → Team"><input className={`${fld('code')} font-mono uppercase tracking-widest`} value={f.code} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="XXXX-0000" /></Field>
          {company.org!.domain.endsWith('.demo') && <p className="text-[11px] text-slate-500 -mt-2">Demo: {company.name}’s access code is <span className="font-mono text-slate-300">{company.org!.joinCode}</span> <button className="text-cool-300 underline cursor-pointer" onClick={() => set('code', company.org!.joinCode)}>fill</button></p>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Full name" required error={errs.name} className="col-span-2"><input className={fld('name')} value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label="Designation" required error={errs.designation}><ChoiceInput ariaLabel="Designation" invalid={!!errs.designation} options={DESIGNATIONS} value={f.designation} onChange={(v) => set('designation', v)} otherPlaceholder="Your job title" /></Field>
            <Field label="Employee ID" hint="Optional"><input className="input" value={f.employeeId} onChange={(e) => set('employeeId', e.target.value)} /></Field>
          </div>
          <Field label="Access you need" hint="Your admin can change this when approving">
            <select className="input" value={f.reqRole} onChange={(e) => set('reqRole', e.target.value)}><option value="engineer">Engineer — register streams, run matching, message partners</option><option value="viewer">Viewer — read-only access</option></select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Password" required error={errs.pw}><input className={fld('pw')} type="password" value={f.pw} onChange={(e) => set('pw', e.target.value)} /></Field>
            <Field label="Confirm" required error={errs.pw2}><input className={fld('pw2')} type="password" value={f.pw2} onChange={(e) => set('pw2', e.target.value)} /></Field>
          </div>
          <Button variant="cool" className="w-full" onClick={step2}>Send join request</Button>
        </>}
        {step === 3 && company && <>
          <Notice tone="cool" icon={<LuCheck />}>Your request to join <b>{company.name}</b> was sent to {admins.map((a) => a.name).join(', ') || 'the company admin'}. You can log in once it is approved.</Notice>
          <div className="rounded-xl border border-ink-600/70 bg-ink-900 p-4 text-sm text-slate-300">
            <div className="text-xs uppercase tracking-wider text-slate-500 mb-2">Demo shortcut</div>
            Log in as the company admin to approve it in <b>Profile &amp; Settings → Team</b>, or approve it here to continue the demo.
            <div className="flex flex-wrap gap-2 mt-3">
              <Button size="sm" variant="primary" onClick={() => { update((s) => ({ ...s, users: s.users.map((u) => (u.id === requestId ? { ...u, status: 'active' } : u)) })); toast('Approved by admin (simulated) — you can log in now'); go('login'); }}>Simulate admin approval</Button>
              <Button size="sm" onClick={() => go('login')}>Go to log in</Button>
            </div>
          </div>
        </>}
      </div>
    </Shell>
  );
}

type SignupForm = { ctoNo: string; ctoIssued: string; ctoValid: string; ctoCat: '' | PollutionDoc['category']; ctoCode: string; labName: string; labDate: string; labTemp: string; labFlow: string };
/** Step-3 block: pollution-board consent certificate and (optional) stack monitoring report. */
function PollutionUpload({ f, set, errs, ctoFile, setCtoFile, labFile, setLabFile, legalName }: {
  f: SignupForm; set: (k: never, v: never) => void; errs: Record<string, string>; legalName: string;
  ctoFile: { name: string; sizeKB: number; mime: string; sha: string } | null; setCtoFile: (v: { name: string; sizeKB: number; mime: string; sha: string } | null) => void;
  labFile: { name: string; sha: string } | null; setLabFile: (v: { name: string; sha: string } | null) => void;
}) {
  const { state } = useApp();
  const [busy, setBusy] = useState('');
  const [ferr, setFerr] = useState('');
  const put = (k: keyof SignupForm, v: string) => (set as unknown as (k: string, v: string) => void)(k, v);
  const pick = async (file: File | undefined, kind: 'cto' | 'lab') => {
    if (!file) return; setFerr('');
    if (!/\.(pdf|png|jpe?g)$/i.test(file.name)) { setFerr(`${file.name}: only PDF, PNG or JPG`); return; }
    if (file.size > MAX_MB * 1024 * 1024) { setFerr(`${file.name}: larger than ${MAX_MB} MB`); return; }
    setBusy(kind);
    const sha = await fingerprint(file);
    setBusy('');
    if (kind === 'cto') setCtoFile({ name: file.name, sizeKB: Math.max(1, Math.round(file.size / 1024)), mime: file.type || 'application/octet-stream', sha }); else setLabFile({ name: file.name, sha });
  };
  const reg = f.ctoNo.trim().length >= 6 ? lookupConsent(state, f.ctoNo) : null;
  const demo = () => {
    const rand = Math.random().toString(16).slice(2).padEnd(16, '0');
    setCtoFile({ name: 'Consent_to_Operate (sample).pdf', sizeKB: 318, mime: 'application/pdf', sha: (rand.repeat(4) + rand).slice(0, 64) });
    put('ctoNo', `CTO/IND-RED/${new Date().getFullYear() - 1}/${Math.floor(1000 + Math.random() * 8999)}`); put('ctoIssued', new Date(Date.now() - 200 * 86400000).toISOString().slice(0, 10));
    put('ctoValid', new Date(Date.now() + 900 * 86400000).toISOString().slice(0, 10)); put('ctoCat', 'Red'); put('ctoCode', 'OSPCB-' + rand.slice(0, 4).toUpperCase() + '-' + rand.slice(4, 8).toUpperCase());
  };
  const drop = (label: string, kind: 'cto' | 'lab', file: { name: string } | null, err?: string) => (
    <label className={`flex items-center gap-2.5 p-3 rounded-xl border border-dashed cursor-pointer ${err ? 'border-red-500' : 'border-ink-500 hover:border-heat-500/60'} bg-ink-900`}>
      {file ? <LuFileCheck className="text-emerald-400 shrink-0" /> : <LuUpload className="text-slate-400 shrink-0" />}
      <span className="text-sm text-slate-300 truncate">{busy === kind ? 'Computing file fingerprint…' : file ? file.name : label}</span>
      <input type="file" accept=".pdf,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => pick(e.target.files?.[0], kind)} />
    </label>);
  return (
    <div className="rounded-xl border border-ink-600/70 p-3.5 space-y-3">
      <div><div className="text-sm text-white font-medium">Pollution board documents</div><p className="text-xs text-slate-400">Required for industrial plants. We match them against the State Pollution Control Board register and use them to verify the heat you declare.</p></div>
      <Field label="Consent to operate (CTO) certificate" required error={errs.ctoFile || ferr}>{drop('Upload CTO certificate', 'cto', ctoFile, errs.ctoFile)}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Consent number" required error={errs.ctoNo} className="col-span-2"><input className="input font-mono uppercase" value={f.ctoNo} placeholder="CTO/IND-RED/2024/0412" onChange={(e) => put('ctoNo', e.target.value.toUpperCase())} /></Field>
        <Field label="Issued on" required error={errs.ctoIssued}><input type="date" className="input" value={f.ctoIssued} max={todayISO()} onChange={(e) => put('ctoIssued', e.target.value)} /></Field>
        <Field label="Valid until" required error={errs.ctoValid}><input type="date" className="input" value={f.ctoValid} onChange={(e) => put('ctoValid', e.target.value)} /></Field>
        <Field label="Category" required error={errs.ctoCat}><select className="input" value={f.ctoCat} onChange={(e) => put('ctoCat', e.target.value)}><option value="">Choose…</option>{['Red', 'Orange', 'Green', 'White'].map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Verification code" required error={errs.ctoCode} hint="Printed under the QR code"><input className="input font-mono uppercase" value={f.ctoCode} onChange={(e) => put('ctoCode', e.target.value.toUpperCase())} /></Field>
      </div>
      {reg && <Notice tone={sameHolder(reg.holder, legalName) ? 'cool' : 'red'}>{sameHolder(reg.holder, legalName) ? <>Found in the board register — holder <b>{reg.holder.replace(' (fictional)', '')}</b>, valid until {reg.ctoValidUntil}.</> : <>This consent number belongs to <b>{reg.holder.replace(' (fictional)', '')}</b> in the board register, not to {legalName || 'your company'}.</>}</Notice>}
      <details className="text-sm"><summary className="cursor-pointer text-slate-300">Stack monitoring report (recommended if you list flue-gas heat)</summary>
        <div className="space-y-3 mt-3">
          <Field label="Latest stack monitoring report" error={errs.labFile}>{drop('Upload lab report', 'lab', labFile, errs.labFile)}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Laboratory" error={errs.labName} className="col-span-2"><input className="input" list="labs" value={f.labName} placeholder="Name of the testing lab" onChange={(e) => put('labName', e.target.value)} /><datalist id="labs">{RECOGNISED_LABS.map((l) => <option key={l} value={l} />)}</datalist></Field>
            <Field label="Tested on" error={errs.labDate}><input type="date" className="input" value={f.labDate} max={todayISO()} onChange={(e) => put('labDate', e.target.value)} /></Field>
            <Field label="Stack temp (°C)"><input className="input" inputMode="decimal" value={f.labTemp} onChange={(e) => put('labTemp', e.target.value)} /></Field>
            <Field label="Stack flow (Nm³/h)" className="col-span-2"><input className="input" inputMode="decimal" value={f.labFlow} onChange={(e) => put('labFlow', e.target.value)} /></Field>
          </div>
        </div>
      </details>
      <button type="button" className="text-xs text-cool-300 hover:underline cursor-pointer" onClick={demo}>Demo: attach a sample consent certificate</button>
      <p className="text-[11px] text-slate-500">Each file gets a SHA-256 fingerprint in your browser, so a certificate copied from another company is caught instantly.</p>
    </div>
  );
}
