import {Card,Badge} from '../components/ui'
import {useStore} from '../hooks/store'
export default function Timeline(){const{events}=useStore()
 const dot={ALLOWED:'bg-emerald-400',BLOCKED:'bg-red-500',REVIEW:'bg-amber-400'}
 return(<Card title="Security incident timeline"><ol className="relative ml-2 border-l border-cyan-400/20">{[...events].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(e=>(
  <li key={e.id} className="mb-5 ml-5"><span className={`absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ${dot[e.decision]}`}/>
   <div className="flex flex-wrap items-center gap-2 text-sm"><span className="font-mono text-cyan-300">{e.time}</span><span className="text-xs text-slate-500">{e.date}</span><b>{e.type}</b><Badge v={e.decision}/></div>
   <div className="mt-1 text-sm">{e.action}</div><div className="text-xs text-slate-400">Agent {e.agent} · Machine {e.machine}</div><div className="text-xs text-slate-300">{e.why}</div></li>))}</ol></Card>)}
