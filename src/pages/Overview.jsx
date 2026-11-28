import {Bot,Cpu,ShieldAlert,Ban,Clock,HeartPulse} from 'lucide-react'
import {PieChart,Pie,Cell,ResponsiveContainer,LineChart,Line,XAxis,YAxis,Tooltip,Legend,CartesianGrid} from 'recharts'
import {Card,Stat,Badge,Sim,tip} from '../components/ui'
import ApprovalPanel from '../components/ApprovalPanel'
import {useStore} from '../hooks/store'
import {MACHINES,KINDS,TREND} from '../data/mock'
const COLORS=['#ef4444','#f59e0b','#22d3ee','#3b82f6']
export default function Overview(){const{agents,events,approvals}=useStore()
 const th=events.filter(e=>e.decision!=='ALLOWED'&&e.category),pie=KINDS.map(k=>({name:k,value:th.filter(e=>e.kind===k).length}))
 return(<>
 <Sim/>
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
  <Stat icon={Bot} label="Total AI agents" value={agents.length}/><Stat icon={Cpu} label="Active machines" value={MACHINES.filter(m=>m.status!=='Idle').length+'/'+MACHINES.length} tone="green"/>
  <Stat icon={ShieldAlert} label="Threats detected" value={th.length} tone="red"/><Stat icon={Ban} label="Blocked actions" value={events.filter(e=>e.decision==='BLOCKED').length} tone="red"/>
  <Stat icon={Clock} label="Pending approvals" value={approvals.length} tone="amber"/><Stat icon={HeartPulse} label="Machine health" value="94%" tone="green"/></div>
 <div className="grid gap-4 xl:grid-cols-3">
  <Card title="Machine status" className="xl:col-span-2"><div className="overflow-x-auto"><table className="w-full"><thead><tr>{['ID','Machine','Temp °C','Pressure bar','Vibration mm/s','Status'].map(h=><th key={h} className="th">{h}</th>)}</tr></thead>
   <tbody>{MACHINES.map(m=><tr key={m.id}><td className="td font-mono">{m.id}</td><td className="td">{m.name}</td><td className="td font-mono">{m.temp}</td><td className="td font-mono">{m.pressure}</td><td className="td font-mono">{m.vib}</td><td className="td"><Badge v={m.status}/></td></tr>)}</tbody></table></div></Card>
  <Card title="Security activity"><ul className="space-y-2">{events.filter(e=>e.decision!=='ALLOWED').slice(0,5).map(e=><li key={e.id} className="flex items-start gap-2 text-sm"><Badge v={e.decision}/><span>{e.action}<span className="block text-xs text-slate-500">{e.time} · {e.agent}</span></span></li>)}</ul></Card>
  <Card title="Threat distribution"><div className="h-64"><ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">{pie.map((_,i)=><Cell key={i} fill={COLORS[i]}/>)}</Pie><Tooltip {...tip}/><Legend wrapperStyle={{fontSize:11}}/></PieChart></ResponsiveContainer></div></Card>
  <Card title="Temperature and vibration trend" className="xl:col-span-2"><div className="h-64"><ResponsiveContainer><LineChart data={TREND}><CartesianGrid stroke="#ffffff10"/><XAxis dataKey="t" stroke="#64748b" fontSize={11}/><YAxis yAxisId="a" stroke="#64748b" fontSize={11}/><YAxis yAxisId="b" orientation="right" stroke="#64748b" fontSize={11}/><Tooltip {...tip}/><Legend wrapperStyle={{fontSize:11}}/>
   <Line yAxisId="a" dataKey="temp" name="Temp °C" stroke="#22d3ee" dot={false} strokeWidth={2}/><Line yAxisId="b" dataKey="vib" name="Vibration mm/s" stroke="#f59e0b" dot={false} strokeWidth={2}/></LineChart></ResponsiveContainer></div></Card></div>
 <ApprovalPanel/></>)}
