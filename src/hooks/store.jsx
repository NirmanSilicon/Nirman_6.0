import {createContext,useContext,useState,useCallback} from 'react'
import {AGENTS,EVENTS,APPROVALS,SCENARIOS,AUTH_MAX_TEMP} from '../data/mock'
const C=createContext()
export const useStore=()=>useContext(C)
export function StoreProvider({children}){
 const [agents,setAgents]=useState(AGENTS)
 const [events,setEvents]=useState(EVENTS)
 const [approvals,setApprovals]=useState(APPROVALS)
 const [notes,setNotes]=useState([])
 const [limit,setLimit]=useState(AUTH_MAX_TEMP)
 const log=useCallback((e)=>{
  const now=new Date(),ev={id:Date.now()+Math.random(),date:now.toISOString().slice(0,10),time:now.toLocaleTimeString('en-GB'),simulated:true,...e}
  setEvents(p=>[ev,...p])
  if(ev.decision!=='ALLOWED')setNotes(p=>[{id:ev.id,text:`${ev.decision}: ${ev.action}`,severity:ev.severity,read:false},...p].slice(0,20))
  return ev},[])
 const toggleAgent=id=>{const a=agents.find(x=>x.id===id);setAgents(p=>p.map(x=>x.id===id?{...x,status:x.status==='active'?'disabled':'active'}:x));log({agent:id,machine:'—',type:'Admin action',action:`Agent ${a.status==='active'?'disabled':'enabled'}`,decision:'ALLOWED',why:'Operator action.'})}
 const togglePerm=(id,perm)=>setAgents(p=>p.map(x=>x.id===id?{...x,perms:x.perms.includes(perm)?x.perms.filter(q=>q!==perm):[...x.perms,perm]}:x))
 const simulate=(agentId,i)=>{const a=agents.find(x=>x.id===agentId)
  if(a.status!=='active')return log({agent:agentId,machine:'—',type:'Disabled agent',action:'Request from disabled agent',decision:'BLOCKED',why:'Agent is disabled.',category:SCENARIOS[0].category,kind:SCENARIOS[0].kind,severity:'Medium'})
  const s=SCENARIOS[i??Math.floor(Math.random()*4)],ev=log({...s,agent:agentId})
  if(s.decision==='REVIEW')setApprovals(p=>[{id:'AP-'+Date.now(),agent:a.name,op:s.action,machine:s.machine,risk:40+Math.floor(Math.random()*40),reason:s.why},...p])
  return ev}
 const decide=(ap,ok)=>{setApprovals(p=>p.filter(x=>x.id!==ap.id))
  log({agent:ap.agent,machine:ap.machine,type:'Human review',action:ap.op,decision:ok?'ALLOWED':'BLOCKED',why:ok?'Approved by operator.':'Rejected by operator.',category:ok?undefined:'Agent Manipulation',severity:'Low'})}
 return <C.Provider value={{agents,events,approvals,notes,setNotes,limit,setLimit,log,toggleAgent,togglePerm,simulate,decide}}>{children}</C.Provider>}
