import {useState} from 'react'
import {BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid,ResponsiveContainer} from 'recharts'
import {Card,Badge,Stat,Sim,tip} from '../components/ui'
import {ShieldAlert,Ban,ScanSearch,Activity} from 'lucide-react'
import {useStore} from '../hooks/store'
export function Reports(){const{events,agents}=useStore(),[from,setFrom]=useState(''),[to,setTo]=useState('')
 const ev=events.filter(e=>(!from||e.date>=from)&&(!to||e.date<=to)),th=ev.filter(e=>e.decision!=='ALLOWED'&&e.category)
 const byDay=Object.entries(th.reduce((a,e)=>({...a,[e.date]:(a[e.date]||0)+1}),{})).sort().map(([d,n])=>({d:d.slice(5),n}))
 const byAgent=agents.map(a=>({n:a.id,events:ev.filter(e=>e.agent===a.id).length}))
 return(<>
 <Sim>Report figures are computed from simulated events.</Sim>
 <Card title="Date range" right={<div className="flex gap-2"><input type="date" className="inp" value={from} onChange={e=>setFrom(e.target.value)}/><input type="date" className="inp" value={to} onChange={e=>setTo(e.target.value)}/></div>}><p className="text-xs text-slate-400">Leave empty to include all dates.</p></Card>
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat icon={ShieldAlert} label="Threats detected" value={th.length} tone="red"/><Stat icon={Ban} label="Unauthorized actions blocked" value={ev.filter(e=>e.decision==='BLOCKED').length} tone="red"/><Stat icon={ScanSearch} label="Product defects identified" value={ev.filter(e=>e.machine==='M-03').length} tone="amber"/><Stat icon={Activity} label="Sensor anomalies" value={th.filter(e=>e.kind==='Sensor Anomalies').length}/></div>
 <div className="grid gap-4 lg:grid-cols-2">
  <Card title="Threats per day"><div className="h-56"><ResponsiveContainer><BarChart data={byDay}><CartesianGrid stroke="#ffffff10"/><XAxis dataKey="d" stroke="#64748b" fontSize={11}/><YAxis allowDecimals={false} stroke="#64748b" fontSize={11}/><Tooltip {...tip}/><Bar dataKey="n" fill="#ef4444" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div></Card>
  <Card title="Agent activity summary"><div className="h-56"><ResponsiveContainer><BarChart data={byAgent}><CartesianGrid stroke="#ffffff10"/><XAxis dataKey="n" stroke="#64748b" fontSize={11}/><YAxis allowDecimals={false} stroke="#64748b" fontSize={11}/><Tooltip {...tip}/><Bar dataKey="events" fill="#22d3ee" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div></Card></div>
 <Card title="Security incident history"><div className="overflow-x-auto"><table className="w-full"><tbody>{th.map(e=><tr key={e.id}><td className="td font-mono">{e.date} {e.time}</td><td className="td">{e.agent}</td><td className="td">{e.action}</td><td className="td"><Badge v={e.severity}/></td><td className="td"><Badge v={e.decision}/></td></tr>)}</tbody></table></div></Card></>)}
export function Settings(){const[s,set]=useState({auto:true,notify:true,strict:false,url:'http://localhost:8000'})
 const T=({k,l})=><label className="flex items-center justify-between border-b border-white/5 py-3 text-sm">{l}<input type="checkbox" checked={s[k]} onChange={e=>set({...s,[k]:e.target.checked})} className="h-4 w-4 accent-cyan-400"/></label>
 return(<><Sim>Settings are not persisted yet. Mode: simulation.</Sim><Card title="Platform settings"><T k="auto" l="Auto-block critical threats"/><T k="notify" l="Threat notifications"/><T k="strict" l="Strict mode: require human approval for all configuration changes"/>
 <div className="mt-4"><div className="mb-1 text-xs text-slate-400">FastAPI backend URL (for future integration)</div><input className="inp w-full max-w-sm" value={s.url} onChange={e=>set({...s,url:e.target.value})}/></div></Card></>)}
