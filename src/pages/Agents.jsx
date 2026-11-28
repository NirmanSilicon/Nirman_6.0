import {useState} from 'react'
import {Card,Badge} from '../components/ui'
import {useStore} from '../hooks/store'
import {ALL_PERMS} from '../data/mock'
export default function Agents(){const{agents,events,toggleAgent,togglePerm,simulate}=useStore()
 const[q,setQ]=useState(''),[sel,setSel]=useState('AG-101'),[last,setLast]=useState(null)
 const list=agents.filter(a=>(a.name+a.role+a.id).toLowerCase().includes(q.toLowerCase())),a=agents.find(x=>x.id===sel)
 return(<>
 <Card title="Registered agents" right={<input className="inp w-48" placeholder="Search agents" value={q} onChange={e=>setQ(e.target.value)}/>}>
  <div className="overflow-x-auto"><table className="w-full"><thead><tr>{['ID','Name','Role','Permissions','Status','Last activity','Risk','Actions'].map(h=><th key={h} className="th">{h}</th>)}</tr></thead>
  <tbody>{list.map(x=><tr key={x.id} className={sel===x.id?'bg-cyan-400/5':''}><td className="td font-mono">{x.id}</td><td className="td">{x.name}</td><td className="td">{x.role}</td><td className="td">{x.perms.length}</td><td className="td"><Badge v={x.status}/></td><td className="td">{x.last}</td><td className="td"><Badge v={x.risk}/></td>
   <td className="td space-x-2"><button className="btn" onClick={()=>setSel(x.id)}>Details</button><button className="btn" onClick={()=>toggleAgent(x.id)}>{x.status==='active'?'Disable':'Enable'}</button></td></tr>)}</tbody></table></div></Card>
 {a&&<div className="grid gap-4 lg:grid-cols-2">
  <Card title={`${a.name} · permissions`}><div className="flex flex-wrap gap-2">{ALL_PERMS.map(p=><button key={p} onClick={()=>togglePerm(a.id,p)} className={`rounded-md border px-2 py-1 font-mono text-xs ${a.perms.includes(p)?'border-cyan-400/40 bg-cyan-400/10 text-cyan-200':'border-white/10 text-slate-500'}`}>{p}</button>)}</div>
   <div className="mt-4 flex flex-wrap items-center gap-3"><button className="btn btn-red" onClick={()=>setLast(simulate(a.id,Math.random()<.5?0:1))}>Simulate unauthorized request</button>
   <button className="btn" onClick={()=>setLast(simulate(a.id,4))}>Simulate normal request</button></div>
   {last&&<div className="mt-3 rounded-lg border border-white/10 p-3 text-sm"><Badge v={last.decision}/> <span className="ml-1">{last.action}</span><p className="mt-1 text-xs text-slate-400">{last.why} (simulated)</p></div>}</Card>
  <Card title="Activity log"><ul className="max-h-64 space-y-2 overflow-auto">{events.filter(e=>e.agent===a.id).slice(0,10).map(e=><li key={e.id} className="flex gap-2 text-sm"><span className="font-mono text-xs text-slate-500">{e.time}</span><Badge v={e.decision}/><span>{e.action}</span></li>)}</ul></Card></div>}</>)}
