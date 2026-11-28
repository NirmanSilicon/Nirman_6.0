import {useEffect,useState} from 'react'
import {NavLink,Outlet,useLocation} from 'react-router-dom'
import {LayoutDashboard,Bot,ScanSearch,Gauge,ShieldAlert,History,FileBarChart,Settings,Bell,ChevronsLeft,Menu,ShieldCheck,User} from 'lucide-react'
import {useStore} from '../hooks/store'
const NAV=[['/','Overview',LayoutDashboard],['/agents','AI Agent Management',Bot],['/quality','Quality Inspection',ScanSearch],['/machines','Machine Monitoring',Gauge],['/threats','Threat Detection',ShieldAlert],['/timeline','Attack Timeline',History],['/reports','Reports',FileBarChart],['/settings','Settings',Settings]]
export default function Layout(){
 const[col,setCol]=useState(false),[open,setOpen]=useState(false),[bell,setBell]=useState(false),[now,setNow]=useState(new Date())
 const{notes,setNotes}=useStore(),loc=useLocation(),title=(NAV.find(n=>n[0]===loc.pathname)||NAV[0])[1],unread=notes.filter(n=>!n.read).length
 useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(t)},[])
 useEffect(()=>setOpen(false),[loc.pathname])
 return(<div className="min-h-screen">
 <aside className={`fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-cyan-400/10 bg-[#080f1d] transition-all ${col?'md:w-[68px]':'md:w-60'} ${open?'translate-x-0':'-translate-x-full md:translate-x-0'}`}>
  <div className="flex h-16 items-center gap-2 border-b border-cyan-400/10 px-4"><ShieldCheck className="shrink-0 text-cyan-300" size={26}/>{!col&&<div><div className="font-semibold tracking-wide">AGENTGUARD <span className="text-cyan-300">5.0</span></div><div className="text-[10px] leading-tight text-slate-400">Secure AI. Protect Industry.<br/>Empower Humans.</div></div>}</div>
  <nav className="flex-1 space-y-1 p-2">{NAV.map(([to,l,I])=>(<NavLink key={to} to={to} end={to==='/'} title={l} className={({isActive})=>`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${isActive?'bg-cyan-400/15 text-cyan-200 shadow-[inset_3px_0_0_#22d3ee]':'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}><I size={18} className="shrink-0"/>{!col&&l}</NavLink>))}</nav>
  <button onClick={()=>setCol(!col)} className="m-2 hidden items-center gap-2 rounded-lg p-2 text-xs text-slate-400 hover:bg-white/5 md:flex"><ChevronsLeft size={16} className={col?'rotate-180':''}/>{!col&&'Collapse'}</button>
 </aside>
 {open&&<div className="fixed inset-0 z-20 bg-black/60 md:hidden" onClick={()=>setOpen(false)}/>}
 <div className={`transition-all ${col?'md:pl-[68px]':'md:pl-60'}`}>
  <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-cyan-400/10 bg-[#070d1a]/90 px-4 backdrop-blur">
   <button className="md:hidden" onClick={()=>setOpen(true)} aria-label="Menu"><Menu/></button>
   <div className="min-w-0"><div className="text-xs text-slate-500">AGENTGUARD / {title}</div><h1 className="truncate font-semibold">{title}</h1></div>
   <div className="ml-auto flex items-center gap-3 text-sm">
    <span className="hidden items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300 sm:flex"><span className="pulse-dot h-2 w-2 rounded-full bg-emerald-400"/>Factory secure</span>
    <span className="hidden font-mono text-xs text-slate-400 lg:block">{now.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})} {now.toLocaleTimeString('en-GB')}</span>
    <div className="relative"><button onClick={()=>{setBell(!bell);setNotes(p=>p.map(n=>({...n,read:true})))}} className="relative rounded-lg p-2 hover:bg-white/5" aria-label="Notifications"><Bell size={18}/>{unread>0&&<span className="absolute -right-0.5 -top-0.5 rounded-full bg-red-500 px-1 text-[10px]">{unread}</span>}</button>
     {bell&&<div className="absolute right-0 mt-2 w-72 rounded-xl border border-cyan-400/20 bg-[#0b1426] p-2 shadow-xl">{!notes.length&&<p className="p-2 text-xs text-slate-400">No new threat notifications.</p>}{notes.slice(0,6).map(n=><div key={n.id} className="border-b border-white/5 p-2 text-xs">{n.text}</div>)}</div>}</div>
    <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-cyan-400/15 text-cyan-200"><User size={16}/></span><div className="hidden text-xs leading-tight md:block">S. Operator<br/><span className="text-slate-500">Safety Officer</span></div></div>
   </div></header>
  <main className="space-y-4 p-4 md:p-6"><Outlet/></main></div></div>)}
