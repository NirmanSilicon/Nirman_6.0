import {Card} from './ui'
import {useStore} from '../hooks/store'
export default function ApprovalPanel(){const{approvals,decide}=useStore()
 return(<Card title={`Human approval queue (${approvals.length})`}>
 {!approvals.length&&<p className="text-sm text-slate-400">No operations awaiting review.</p>}
 <div className="grid gap-3 md:grid-cols-2">{approvals.map(a=>(<div key={a.id} className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-sm">
  <div className="flex justify-between gap-2"><b>{a.op}</b><span className="font-mono text-amber-300">risk {a.risk}</span></div>
  <div className="mt-1 text-xs text-slate-400">{a.agent} · machine {a.machine}</div><div className="mt-1 text-xs">{a.reason}</div>
  <div className="mt-2 flex gap-2"><button className="btn btn-green" onClick={()=>decide(a,true)}>Approve</button><button className="btn btn-red" onClick={()=>decide(a,false)}>Reject</button></div></div>))}</div></Card>)}
