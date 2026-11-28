import {useState} from 'react'
import {Card,Badge} from '../components/ui'
import ApprovalPanel from '../components/ApprovalPanel'
import {useStore} from '../hooks/store'
import {CATS} from '../data/mock'
const SEV=['Critical','High','Medium','Low']
export default function Threats(){const{events}=useStore(),[cat,setCat]=useState(''),[sev,setSev]=useState(''),[date,setDate]=useState(''),[q,setQ]=useState('')
 const th=events.filter(e=>e.decision!=='ALLOWED'&&e.category),list=th.filter(e=>(!cat||e.category===cat)&&(!sev||e.severity===sev)&&(!date||e.date===date)&&(e.action+e.type).toLowerCase().includes(q.toLowerCase()))
 return(<>
 <div className="grid gap-3 md:grid-cols-3">{CATS.map((c,i)=><div key={c} className="glass p-4"><div className="text-xs text-slate-400">{'ABC'[i]}. {c}</div><div className="mt-2 font-mono text-2xl text-red-300">{th.filter(e=>e.category===c).length}</div></div>)}</div>
 <Card title="Detected threats" right={<div className="flex flex-wrap gap-2"><input className="inp w-40" placeholder="Search" value={q} onChange={e=>setQ(e.target.value)}/>
  <select className="inp" value={cat} onChange={e=>setCat(e.target.value)}><option value="">All categories</option>{CATS.map(c=><option key={c}>{c}</option>)}</select>
  <select className="inp" value={sev} onChange={e=>setSev(e.target.value)}><option value="">All severities</option>{SEV.map(c=><option key={c}>{c}</option>)}</select>
  <input type="date" className="inp" value={date} onChange={e=>setDate(e.target.value)}/></div>}>
  <div className="overflow-x-auto"><table className="w-full"><thead><tr>{['Date','Time','Category','Type','Action','Severity','Decision'].map(h=><th key={h} className="th">{h}</th>)}</tr></thead>
  <tbody>{list.map(e=><tr key={e.id}><td className="td font-mono">{e.date}</td><td className="td font-mono">{e.time}</td><td className="td">{e.category}</td><td className="td">{e.type}</td><td className="td">{e.action}</td><td className="td"><Badge v={e.severity}/></td><td className="td"><Badge v={e.decision}/></td></tr>)}</tbody></table>
  {!list.length&&<p className="py-6 text-center text-sm text-slate-400">No threats match these filters.</p>}</div></Card>
 <ApprovalPanel/></>)}
