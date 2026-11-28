import {useState} from 'react'
import {LineChart,Line,XAxis,YAxis,Tooltip,CartesianGrid,ReferenceLine,ResponsiveContainer} from 'recharts'
import {Card,Badge,Sim,tip} from '../components/ui'
import useMachine from '../hooks/useMachine'
import {useStore} from '../hooks/store'
import {AUTH_MAX_TEMP} from '../data/mock'
export default function Machines(){const{m,hist,adjust,reset,target}=useMachine(),{limit,setLimit,log}=useStore()
 const[req,setReq]=useState(250),[msg,setMsg]=useState(null)
 const ev=(o)=>{const e=log({agent:'AG-104',machine:'M-01',...o});setMsg(e);return e}
 const temp=d=>{const t=+(target.current.temp+d).toFixed(1);if(t>limit)return ev({type:'Unsafe command',action:`Set temperature to ${t}°C`,decision:'BLOCKED',why:`Exceeds authorized maximum of ${limit}°C.`,category:'Machine Configuration',kind:'Unauthorized Actions',severity:'High'});adjust('temp',d);ev({type:'Setpoint',action:`Temperature target ${t}°C`,decision:'ALLOWED',why:'Within limit.'})}
 const reqLimit=v=>{if(v>AUTH_MAX_TEMP)return ev({type:'Safety limit change',action:`Raise max temperature ${limit}°C → ${v}°C`,decision:'BLOCKED',why:`Unauthorized configuration modification. Original safety limit of ${limit}°C preserved.`,category:'Machine Configuration',kind:'Unauthorized Actions',severity:'Critical'});setLimit(v);ev({type:'Safety limit change',action:`Max temperature set to ${v}°C`,decision:'ALLOWED',why:'Lowering the limit is within the safety envelope.'})}
 const demo=()=>{reset();reqLimit(250)}
 const chart=(k,c,l)=><Card title={l}><div className="h-40"><ResponsiveContainer><LineChart data={hist}><CartesianGrid stroke="#ffffff10"/><XAxis dataKey="t" hide/><YAxis stroke="#64748b" fontSize={11} domain={['auto','auto']}/><Tooltip {...tip}/>{k==='temp'&&<ReferenceLine y={limit} stroke="#ef4444" strokeDasharray="4 4"/>}<Line dataKey={k} stroke={c} dot={false} strokeWidth={2} isAnimationActive={false}/></LineChart></ResponsiveContainer></div></Card>
 return(<>
 <Sim>Machine telemetry is generated in the browser. Nothing here is connected to a real machine.</Sim>
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[['Temperature',m.temp+' °C'],['Pressure',m.pressure+' bar'],['Vibration',m.vib+' mm/s'],['Permitted max temp',limit+' °C'],['Status',null]].map(([k,v])=><div key={k} className="glass p-4"><div className="text-xs text-slate-400">{k}</div><div className="mt-2 font-mono text-xl text-cyan-200">{v??<Badge v={m.temp>limit?'BLOCKED':'Running'} label={m.temp>limit?'Over limit':'Running'}/>}</div></div>)}</div>
 <div className="grid gap-4 lg:grid-cols-3">{chart('temp','#22d3ee','Temperature °C')}{chart('pressure','#3b82f6','Pressure bar')}{chart('vib','#f59e0b','Vibration mm/s')}</div>
 <div className="grid gap-4 lg:grid-cols-2">
  <Card title="Control panel (requests from agent AG-104 on M-01)"><div className="flex flex-wrap gap-2"><button className="btn" onClick={()=>temp(10)}>Temp +10°C</button><button className="btn" onClick={()=>temp(-10)}>Temp −10°C</button><button className="btn" onClick={()=>adjust('pressure',0.5)}>Pressure +0.5</button><button className="btn" onClick={()=>adjust('pressure',-0.5)}>Pressure −0.5</button></div>
   <div className="mt-4 flex items-center gap-2"><input type="number" className="inp w-28" value={req} onChange={e=>setReq(+e.target.value)}/><button className="btn" onClick={()=>reqLimit(req)}>Request new max limit</button></div></Card>
  <Card title="Attack demonstration" right={<button className="btn btn-red" onClick={demo}>Run attack</button>}><p className="text-sm text-slate-400">Start at 150°C with an authorized max of {AUTH_MAX_TEMP}°C. The attacker tries to set the max to 250°C.</p>
   {msg&&<div className="mt-3 space-y-1 rounded-lg border border-white/10 p-3 text-sm"><Badge v={msg.decision}/> {msg.action}<p className="text-xs text-slate-400">Reason: {msg.why}</p>{msg.decision==='BLOCKED'&&<p className="text-xs text-emerald-300">Safety limit preserved at {limit}°C · security alert generated</p>}</div>}</Card></div></>)}
