import { useState } from 'react';
import { LuUser, LuBuilding2, LuLock, LuBell, LuDatabase, LuLogOut, LuRotateCcw, LuTrash2, LuCheck, LuUsers, LuUserPlus, LuShieldCheck, LuFileCheck, LuKeyRound, LuCopy, LuRefreshCw } from 'react-icons/lu';
import { useApp, roleLabel, orgRoleLabel } from '../lib/store';
import { Badge, Button, Card, DataTag, EmptyState, Field, Modal, Notice, PageHeader, Tabs } from '../components/ui';
import { DefaultsEditor } from './Engineering';
import { LuSettings2 } from 'react-icons/lu';
import { NetworkMap } from '../components/NetworkMap';
import type { Industry, Notification, OrgRole, Role, User } from '../types';
import { fmtDate, nowISO, timeAgo, uid } from '../lib/util';
import { INDUSTRIES } from './Sources';
import { makeJoinCode } from './Auth';

export default function Settings() {
  const { state, user, facility, update, toast, go, resetDemo } = useApp();
  const hasRequests = !!facility && user?.orgRole === 'admin' && state.users.some((u) => u.facilityId === facility.id && u.status === 'pending');
  const [tab, setTab] = useState<'profile' | 'company' | 'team' | 'account' | 'notifications' | 'engineering' | 'data'>(hasRequests ? 'team' : facility?.org?.kyc === 'pending' ? 'company' : 'profile');
  const [inv, setInv] = useState({ name: '', email: '', title: '', role: 'engineer' as OrgRole });
  const [p, setP] = useState({ name: user!.name, title: user!.title, phone: user!.phone, email: user!.email });
  const [c, setC] = useState(() => ({ name: facility?.name ?? '', industry: (facility?.industry ?? 'Other') as Industry, address: facility?.address ?? '', x: facility?.x ?? 30, y: facility?.y ?? 20, description: facility?.description ?? '', contactName: facility?.contactName ?? '', contactEmail: facility?.contactEmail ?? '', contactPhone: facility?.contactPhone ?? '', employees: facility?.employees ?? '' }));
  const [pw, setPw] = useState({ cur: '', next: '', conf: '' });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<'reset' | 'delete' | null>(null);

  const saveProfile = () => {
    const e: Record<string, string> = {};
    if (p.name.trim().length < 2) e.name = 'Required';
    if (!/^\S+@\S+\.\S+$/.test(p.email)) e.email = 'Invalid email';
    else if (state.users.some((u) => u.id !== user!.id && u.email === p.email.trim().toLowerCase())) e.email = 'Email already in use';
    setErrs(e); if (Object.keys(e).length) return;
    update((s) => ({ ...s, users: s.users.map((u) => (u.id === user!.id ? { ...u, name: p.name.trim(), title: p.title, phone: p.phone, email: p.email.trim().toLowerCase() } : u)) }));
    toast('Profile saved');
  };
  const saveCompany = () => {
    const e: Record<string, string> = {};
    if (c.name.trim().length < 2) e.cname = 'Required';
    if (!c.address.trim()) e.address = 'Required';
    if (c.contactEmail && !/^\S+@\S+\.\S+$/.test(c.contactEmail)) e.contactEmail = 'Invalid email';
    setErrs(e); if (Object.keys(e).length) return;
    update((s) => ({ ...s, facilities: s.facilities.map((f) => (f.id === facility!.id ? { ...f, ...c, name: c.name.trim(), address: c.address.trim() } : f)) }));
    toast('Company profile saved');
  };
  const savePw = () => {
    const e: Record<string, string> = {};
    if (pw.cur !== user!.password) e.cur = 'Current password is incorrect';
    if (pw.next.length < 8) e.next = 'At least 8 characters';
    if (pw.next !== pw.conf) e.conf = 'Passwords do not match';
    setErrs(e); if (Object.keys(e).length) return;
    update((s) => ({ ...s, users: s.users.map((u) => (u.id === user!.id ? { ...u, password: pw.next } : u)) }));
    setPw({ cur: '', next: '', conf: '' }); toast('Password changed');
  };
  const setRole = (role: Role) => { update((s) => ({ ...s, users: s.users.map((u) => (u.id === user!.id ? { ...u, role } : u)) })); toast(`Role changed to ${roleLabel[role]}`); };
  const pref = (k: keyof User['notifyPrefs']) => update((s) => ({ ...s, users: s.users.map((u) => (u.id === user!.id ? { ...u, notifyPrefs: { ...u.notifyPrefs, [k]: !u.notifyPrefs[k] } } : u)) }));
  const logout = () => { update((s) => ({ ...s, currentUserId: null })); go('home'); toast('Logged out', 'info'); };
  const er = (k: string) => (errs[k] ? 'invalid' : '');
  const bytes = (() => { try { return new Blob([JSON.stringify(state)]).size; } catch { return 0; } })();

  return (
    <>
      <PageHeader title="Profile & Settings" subtitle={`${user!.name} · ${roleLabel[user!.role]}${facility ? ` · ${facility.name}` : ''}`} />
      <div className="mb-4 overflow-x-auto"><Tabs value={tab} onChange={(v) => { setTab(v); setErrs({}); }} tabs={[{ id: 'profile', label: <span className="flex items-center gap-1.5"><LuUser /> Profile</span> }, { id: 'company', label: <span className="flex items-center gap-1.5"><LuBuilding2 /> Organisation</span> }, { id: 'team', label: <span className="flex items-center gap-1.5"><LuUsers /> Team{hasRequests && <span className="w-1.5 h-1.5 rounded-full bg-heat-400" />}</span> }, { id: 'account', label: <span className="flex items-center gap-1.5"><LuLock /> Account</span> }, { id: 'notifications', label: <span className="flex items-center gap-1.5"><LuBell /> Notifications</span> }, { id: 'engineering', label: <span className="flex items-center gap-1.5"><LuSettings2 /> Engineering defaults</span> }, { id: 'data', label: <span className="flex items-center gap-1.5"><LuDatabase /> Demo data</span> }]} /></div>
      {tab === 'profile' && (
        <Card title="User profile" className="max-w-2xl">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Full name" error={errs.name}><input className={`input ${er('name')}`} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
            <Field label="Job title"><input className="input" value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} /></Field>
            <Field label="Email" error={errs.email}><input className={`input ${er('email')}`} value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} /></Field>
            <Field label="Phone"><input className="input" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end mt-4"><Button variant="primary" onClick={saveProfile}>Save profile</Button></div>
        </Card>
      )}
      {tab === 'company' && facility?.org && (
        <Card title="Organisation verification" className="max-w-3xl mb-4" action={<Badge tone={facility.org.kyc === 'verified' ? 'green' : facility.org.kyc === 'pending' ? 'amber' : 'red'} className="capitalize">{facility.org.kyc}</Badge>}>
          <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
            <div><dt className="text-xs text-slate-500">Registered legal name</dt><dd className="text-white">{facility.org.legalName}</dd></div>
            <div><dt className="text-xs text-slate-500">Organisation type</dt><dd className="text-white capitalize">{facility.org.type === 'industrial' ? 'Industrial facility' : facility.org.type === 'building' ? 'Building / campus' : 'Research / analyst'}</dd></div>
            <div><dt className="text-xs text-slate-500">GSTIN</dt><dd className="text-white font-mono">{facility.org.gstin}</dd></div>
            <div><dt className="text-xs text-slate-500">CIN / Udyam</dt><dd className="text-white font-mono">{facility.org.cin || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">Licence no.</dt><dd className="text-white font-mono">{facility.org.licence}</dd></div>
            <div><dt className="text-xs text-slate-500">Submitted</dt><dd className="text-white">{fmtDate(facility.org.submittedAt)}</dd></div>
            <div><dt className="text-xs text-slate-500">Registered by</dt><dd className="text-white">{facility.org.signatory}</dd></div>
            <div><dt className="text-xs text-slate-500">Employee email domain</dt><dd className="text-white font-mono">@{facility.org.domain}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs text-slate-500 mb-1">Documents</dt><dd className="flex flex-wrap gap-1.5">{facility.org.docs.map((d) => <Badge key={d} tone="slate"><LuFileCheck /> {d}</Badge>)}</dd></div>
          </dl>
          {facility.org.kyc === 'pending' ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="text-xs text-slate-400 flex-1 min-w-[220px]">In production an operations analyst checks the GSTIN against the GST portal and reviews the licence and authorisation letter. Here the review is simulated.</p>
              <Button variant="primary" size="sm" onClick={() => { update((s) => ({ ...s, facilities: s.facilities.map((x) => (x.id === facility.id ? { ...x, verification: 'verified', org: { ...x.org!, kyc: 'verified' } } : x)), notifications: [{ id: uid('n'), userId: user!.id, kind: 'system', title: 'Organisation verified (simulated)', body: `${facility.org!.legalName} now carries the Verified badge.`, route: 'settings', createdAt: nowISO(), read: false }, ...s.notifications] })); toast('Organisation verified (simulated review)'); }}><LuShieldCheck /> Simulate verification approval</Button>
            </div>
          ) : <p className="text-xs text-slate-400 mt-4">Verified organisations show a Verified badge on their streams, on the map and in match results.</p>}
        </Card>
      )}
      {tab === 'company' && (facility ? (
        <Card title="Company profile" action={<DataTag kind={facility.verification} />} className="max-w-3xl">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Company / facility name" error={errs.cname}><input className={`input ${er('cname')}`} value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
            <Field label="Industry"><select className="input" value={c.industry} onChange={(e) => setC({ ...c, industry: e.target.value as Industry })}>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></Field>
            <Field label="Address" error={errs.address} className="sm:col-span-2"><input className={`input ${er('address')}`} value={c.address} onChange={(e) => setC({ ...c, address: e.target.value })} /></Field>
            <div className="sm:col-span-2"><span className="block text-xs text-slate-300 mb-1.5">Location ({c.x} km E, {c.y} km N) — click to move</span><NetworkMap compact height={170} facilities={state.facilities} sources={state.sources} demands={state.demands} hotspots={[]} clusters={state.clusters} matches={[]} onPick={(x, y) => setC({ ...c, x, y })} pickPoint={{ x: c.x, y: c.y }} /></div>
            <Field label="Description" className="sm:col-span-2"><textarea className="input min-h-[70px]" value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} /></Field>
            <Field label="Employees"><input className="input" value={c.employees} onChange={(e) => setC({ ...c, employees: e.target.value })} /></Field>
            <Field label="Contact person"><input className="input" value={c.contactName} onChange={(e) => setC({ ...c, contactName: e.target.value })} /></Field>
            <Field label="Contact email" error={errs.contactEmail}><input className={`input ${er('contactEmail')}`} value={c.contactEmail} onChange={(e) => setC({ ...c, contactEmail: e.target.value })} /></Field>
            <Field label="Contact phone"><input className="input" value={c.contactPhone} onChange={(e) => setC({ ...c, contactPhone: e.target.value })} /></Field>
          </div>
          <Notice tone="cool" className="mt-4">Verification status is set by HEATBRIDGE after document checks — it cannot be changed here.</Notice>
          <div className="flex justify-end mt-4"><Button variant="primary" onClick={saveCompany}>Save company profile</Button></div>
        </Card>
      ) : <div className="panel max-w-2xl"><EmptyState icon={<LuBuilding2 />} title="No company linked" body="Analyst accounts are independent. Facility profiles are created when you register a heat source or demand." /></div>)}
      {tab === 'team' && (() => {
        const all = facility ? state.users.filter((u) => u.facilityId === facility.id) : [user!];
        const members = all.filter((u) => u.status !== 'pending' && u.status !== 'rejected');
        const pending = all.filter((u) => u.status === 'pending');
        const isAdmin = user!.orgRole === 'admin' || !user!.orgRole;
        const myDomain = user!.email.split('@')[1];
        const invite = () => {
          const e: Record<string, string> = {};
          if (inv.name.trim().length < 2) e.iname = 'Required';
          if (!/^\S+@\S+\.\S+$/.test(inv.email)) e.iemail = 'Enter a valid email';
          else if (inv.email.split('@')[1]?.toLowerCase() !== myDomain) e.iemail = `Must be an @${myDomain} address`;
          else if (state.users.some((u) => u.email === inv.email.trim().toLowerCase())) e.iemail = 'Already a member';
          setErrs(e); if (Object.keys(e).length) return;
          update((s) => ({ ...s, users: [...s.users, { id: uid('u'), name: inv.name.trim(), email: inv.email.trim().toLowerCase(), password: '', role: user!.role, title: inv.title.trim() || orgRoleLabel[inv.role], phone: '', facilityId: user!.facilityId, orgRole: inv.role, status: 'invited', teamOnly: true, demo: user!.demo, notifyPrefs: { matches: true, messages: true, hotspots: true, billing: false } }] }));
          toast(`Invitation sent to ${inv.email} (simulated — no email leaves this demo)`); setInv({ name: '', email: '', title: '', role: 'engineer' });
        };
        const setMember = (id: string, patch: Partial<User>) => update((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) }));
        return (
          <div className="grid lg:grid-cols-[1fr_360px] gap-4 max-w-5xl">
            {facility?.org && isAdmin && (
              <Card title="Company access code" subtitle="Share with employees so they can request to join" className="lg:col-span-2" action={<LuKeyRound className="text-heat-400" />}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-2xl tracking-[.25em] text-white bg-ink-900 border border-ink-600 rounded-xl px-4 py-2">{facility.org.joinCode}</span>
                  <Button size="sm" onClick={() => { navigator.clipboard?.writeText(facility.org!.joinCode).then(() => toast('Access code copied'), () => toast('Copy not available here', 'warn')); }}><LuCopy /> Copy</Button>
                  <Button size="sm" variant="ghost" onClick={() => { const code = makeJoinCode(facility.name); update((s) => ({ ...s, facilities: s.facilities.map((x) => (x.id === facility.id ? { ...x, org: { ...x.org!, joinCode: code } } : x)) })); toast('New access code generated — the old one no longer works'); }}><LuRefreshCw /> Regenerate</Button>
                </div>
                <p className="text-xs text-slate-400 mt-3">Employees sign up with an <span className="text-white">@{facility.org.domain}</span> email, select <span className="text-white">{facility.org.legalName}</span> and enter this code. Every request still needs your approval below. Regenerate the code if it leaks.</p>
              </Card>
            )}
            {isAdmin && pending.length > 0 && (
              <Card title={`Join requests (${pending.length})`} subtitle="Employees waiting for approval" className="lg:col-span-2">
                <ul className="divide-y divide-ink-700/60">{pending.map((m) => (
                  <li key={m.id} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="flex-1 min-w-0"><div className="text-sm text-white">{m.name} <Badge tone="amber" className="ml-1">Pending</Badge></div><div className="text-xs text-slate-400 truncate">{m.email} · {m.title}{m.employeeId ? ` · ID ${m.employeeId}` : ''}{m.requestedAt ? ` · ${timeAgo(m.requestedAt)}` : ''}</div></div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <select className="input !w-auto !h-8 !py-0 !text-xs" value={m.orgRole ?? 'engineer'} onChange={(e) => setMember(m.id, { orgRole: e.target.value as OrgRole })} aria-label={`Role for ${m.name}`}>{(Object.keys(orgRoleLabel) as OrgRole[]).map((r) => <option key={r} value={r}>{orgRoleLabel[r]}</option>)}</select>
                      <Button size="sm" variant="cool" onClick={() => { setMember(m.id, { status: 'active' }); toast(`${m.name} approved — they can log in now`); }}><LuCheck /> Approve</Button>
                      <Button size="sm" variant="ghost" className="!text-red-300" onClick={() => { setMember(m.id, { status: 'rejected' }); toast(`${m.name}'s request declined`, 'info'); }}>Decline</Button>
                    </div>
                  </li>))}</ul>
              </Card>
            )}
            <Card title="Team members" subtitle={facility ? `${facility.org?.legalName ?? facility.name}` : 'Independent analyst account'}>
              <ul className="divide-y divide-ink-700/60">{members.map((m) => (
                <li key={m.id} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="flex-1 min-w-0"><div className="text-sm text-white">{m.name}{m.id === user!.id && <span className="text-slate-500"> (you)</span>}</div><div className="text-xs text-slate-400 truncate">{m.email} · {m.title}</div></div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {m.status === 'invited' && <Badge tone="amber">Invited</Badge>}
                    {isAdmin && m.id !== user!.id ? (
                      <select className="input !w-auto !h-8 !py-0 !text-xs" value={m.orgRole ?? 'engineer'} onChange={(e) => { setMember(m.id, { orgRole: e.target.value as OrgRole }); toast(`${m.name} is now ${orgRoleLabel[e.target.value as OrgRole]}`); }} aria-label={`Role for ${m.name}`}>{(Object.keys(orgRoleLabel) as OrgRole[]).map((r) => <option key={r} value={r}>{orgRoleLabel[r]}</option>)}</select>
                    ) : <Badge tone="cool">{orgRoleLabel[m.orgRole ?? 'admin']}</Badge>}
                    {isAdmin && m.status === 'invited' && <Button size="sm" variant="ghost" onClick={() => { setMember(m.id, { status: 'active', password: 'demo1234' }); toast(`${m.name} accepted (simulated) — password demo1234`); }}>Simulate acceptance</Button>}
                    {isAdmin && m.id !== user!.id && <Button size="sm" variant="ghost" className="!text-red-300" onClick={() => { update((s) => ({ ...s, users: s.users.filter((u) => u.id !== m.id) })); toast(`${m.name} removed`, 'info'); }}>Remove</Button>}
                  </div>
                </li>))}</ul>
              <p className="text-[11px] text-slate-500 mt-3">Admins manage the organisation and team · Engineers register streams, match and message · Viewers have read-only access.</p>
            </Card>
            {facility && (isAdmin ? (
              <Card title="Invite a colleague" action={<LuUserPlus className="text-heat-400" />}>
                <div className="space-y-3">
                  <Field label="Full name" error={errs.iname}><input className={`input ${er('iname')}`} value={inv.name} onChange={(e) => setInv({ ...inv, name: e.target.value })} /></Field>
                  <Field label="Official email" error={errs.iemail} hint={`Must be on @${myDomain}`}><input className={`input ${er('iemail')}`} value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} placeholder={`name@${myDomain}`} /></Field>
                  <Field label="Designation"><input className="input" value={inv.title} onChange={(e) => setInv({ ...inv, title: e.target.value })} /></Field>
                  <Field label="Role"><select className="input" value={inv.role} onChange={(e) => setInv({ ...inv, role: e.target.value as OrgRole })}>{(Object.keys(orgRoleLabel) as OrgRole[]).map((r) => <option key={r} value={r}>{orgRoleLabel[r]}</option>)}</select></Field>
                  <Button variant="primary" className="w-full" onClick={invite}><LuUserPlus /> Send invitation</Button>
                </div>
              </Card>
            ) : <Notice tone="cool">Only organisation admins can invite or remove members.</Notice>)}
          </div>
        );
      })()}
      {tab === 'account' && (
        <div className="grid lg:grid-cols-2 gap-4 max-w-5xl">
          <Card title="Role">
            <div className="grid gap-2">{(Object.keys(roleLabel) as Role[]).map((r) => (
              <button key={r} onClick={() => setRole(r)} disabled={r !== 'analyst' && !facility && false} className={`flex items-center justify-between p-3 rounded-xl border text-sm cursor-pointer ${user!.role === r ? 'border-heat-500 bg-heat-500/[.07] text-white' : 'border-ink-600 text-slate-300 hover:border-ink-500'}`}>{roleLabel[r]}{user!.role === r && <LuCheck className="text-heat-400" />}</button>))}</div>
            <p className="text-[11px] text-slate-500 mt-3">Role controls which registration forms you see. In production a role change would require company-admin approval.</p>
          </Card>
          <Card title="Change password">
            <div className="space-y-3">
              <Field label="Current password" error={errs.cur}><input type="password" className={`input ${er('cur')}`} value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} /></Field>
              <Field label="New password" error={errs.next}><input type="password" className={`input ${er('next')}`} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
              <Field label="Confirm new password" error={errs.conf}><input type="password" className={`input ${er('conf')}`} value={pw.conf} onChange={(e) => setPw({ ...pw, conf: e.target.value })} /></Field>
              <Button variant="primary" onClick={savePw}>Update password</Button>
            </div>
            <Notice tone="violet" className="mt-4">Simulated authentication: credentials live in this browser's storage only. A production build would use a hosted identity provider.</Notice>
          </Card>
          <Card title="Session" className="lg:col-span-2">
            <div className="flex flex-wrap gap-2">
              <Button onClick={logout}><LuLogOut /> Log out</Button>
              {!user!.demo && <Button variant="danger" onClick={() => setConfirm('delete')}><LuTrash2 /> Delete my account</Button>}
              {user!.demo && <Badge tone="slate" className="self-center">Demo accounts cannot be deleted</Badge>}
            </div>
          </Card>
        </div>
      )}
      {tab === 'notifications' && (
        <Card title="Notification preferences" className="max-w-2xl">
          {([['matches', 'New potential matches', 'When a newly registered stream screens as viable against yours'], ['messages', 'Messages & connection requests', 'Requests, acceptances and new messages'], ['hotspots', 'New industrial hotspots', 'Simulated satellite discoveries in your region']] as const).map(([k, t, d]) => (
            <label key={k} className="flex items-center justify-between gap-4 py-3 border-b border-ink-700/60 last:border-0 cursor-pointer">
              <span><span className="block text-sm text-white">{t}</span><span className="block text-xs text-slate-400">{d}</span></span>
              <button type="button" role="switch" aria-checked={user!.notifyPrefs[k]} onClick={() => pref(k)} className={`w-10 h-6 rounded-full relative transition cursor-pointer ${user!.notifyPrefs[k] ? 'bg-heat-500' : 'bg-ink-600'}`}><span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${user!.notifyPrefs[k] ? 'left-5' : 'left-1'}`} /></button>
            </label>))}
          <p className="text-[11px] text-slate-500 mt-3">In-app only in this demo; no emails are sent.</p>
        </Card>
      )}
      {tab === 'engineering' && <><Notice className="mb-3">Every limit, weight, unit cost, tariff and emission factor used by the engineering screen and the shared network. Changes recalculate all results.</Notice><DefaultsEditor overrides={state.engOverrides ?? {}} onSave={(o) => { update((st) => ({ ...st, engOverrides: o })); toast('Engineering defaults saved'); }} /></>}
      {tab === 'data' && (
        <Card title="Demo data & storage" className="max-w-2xl">
          <p className="text-sm text-slate-300">All data is stored locally in this browser (mock backend). It holds {state.facilities.length} facilities, {state.sources.length} sources, {state.demands.length} demands, {state.messages.length} messages and {state.notifications.length} notifications · ≈ {(bytes / 1024).toFixed(0)} KB.</p>
          <div className="flex flex-wrap gap-2 mt-4"><Button variant="danger" onClick={() => setConfirm('reset')}><LuRotateCcw /> Reset demo data</Button></div>
          <Notice tone="amber" className="mt-4">All companies, people, figures, satellite observations and reviews are fictional. HEATBRIDGE has no partnerships with real companies.</Notice>
        </Card>
      )}
      <Modal open={confirm === 'reset'} onClose={() => setConfirm(null)} title="Reset demo data?" footer={<><Button onClick={() => setConfirm(null)}>Cancel</Button><Button variant="danger" onClick={() => { resetDemo(); setConfirm(null); toast('Demo data restored to the original state'); }}>Reset</Button></>}>
        <p className="text-sm text-slate-300">Registrations, messages and reports you created will be removed and the original fictional dataset restored. Accounts you created will be deleted.</p>
      </Modal>
      <Modal open={confirm === 'delete'} onClose={() => setConfirm(null)} title="Delete account?" footer={<><Button onClick={() => setConfirm(null)}>Cancel</Button><Button variant="danger" onClick={() => { update((s) => ({ ...s, users: s.users.filter((u) => u.id !== user!.id), currentUserId: null })); setConfirm(null); go('home'); toast('Account deleted', 'info'); }}>Delete</Button></>}>
        <p className="text-sm text-slate-300">Your user account will be removed. Facility records stay so that existing conversations remain readable.</p>
      </Modal>
    </>
  );
}

export function Notifications() {
  const { state, user, update, go } = useApp();
  const [kind, setKind] = useState<'all' | Notification['kind']>('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const mine = state.notifications.filter((n) => (n.userId === user?.id || n.userId === 'all') && (kind === 'all' || n.kind === kind) && (!unreadOnly || !n.read));
  const label: Record<Notification['kind'], string> = { match: 'Matches', connection: 'Connection requests', accepted: 'Accepted requests', message: 'Messages', report: 'Reports', billing: 'Subscription', hotspot: 'Hotspots', system: 'System' };
  const set = (id: string, read: boolean) => update((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read } : n)) }));
  return (
    <>
      <PageHeader title="Notification centre" subtitle="Matches, connection requests, messages, report updates, subscription changes and new hotspots."
        actions={<><Button onClick={() => update((s) => ({ ...s, notifications: s.notifications.map((n) => (n.userId === user?.id || n.userId === 'all' ? { ...n, read: true } : n)) }))}>Mark all read</Button>
          <Button variant="ghost" onClick={() => update((s) => ({ ...s, notifications: s.notifications.filter((n) => !(n.userId === user?.id && n.read)) }))}>Clear read</Button></>} />
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <select className="input !w-auto" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label="Filter by type"><option value="all">All types</option>{Object.entries(label).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" className="accent-amber-500" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} /> Unread only</label>
      </div>
      <div className="panel divide-y divide-ink-700/60">
        {mine.length === 0 ? <EmptyState icon={<LuBell />} title="Nothing here" body="No notifications match this filter." /> : mine.map((n) => (
          <div key={n.id} className={`flex items-start gap-3 p-4 ${n.read ? 'opacity-65' : ''}`}>
            <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.read ? 'bg-ink-500' : 'bg-heat-400'}`} />
            <button className="flex-1 min-w-0 text-left cursor-pointer" onClick={() => { set(n.id, true); go(n.route as never); }}>
              <div className="flex items-center gap-2 flex-wrap"><span className="text-sm text-white">{n.title}</span><Badge tone="slate">{label[n.kind]}</Badge>{n.userId === 'all' && <Badge tone="violet">Network-wide</Badge>}</div>
              <div className="text-sm text-slate-400 mt-0.5">{n.body}</div><div className="text-[11px] text-slate-500 mt-1">{timeAgo(n.createdAt)}</div>
            </button>
            <Button size="sm" variant="ghost" onClick={() => set(n.id, !n.read)}>{n.read ? 'Mark unread' : 'Mark read'}</Button>
          </div>
        ))}
      </div>
    </>
  );
}
