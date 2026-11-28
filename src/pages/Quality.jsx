import {useState} from 'react'
import {UploadCloud,ScanSearch} from 'lucide-react'
import {Card,Badge,Sim} from '../components/ui'
import {useStore} from '../hooks/store'
// TODO: replace with POST /api/inspect (FastAPI + trained defect model)
const runInspection=(attack)=>new Promise(r=>setTimeout(()=>r({cls:'Damaged screw thread',conf:attack?94.2:96.8,agent:attack?'Defect-free (PASS)':'Defective (REJECT)',attack}),900))
export default function Quality(){const{log}=useStore()
 const[img,setImg]=useState(null),[attack,setAttack]=useState(false),[res,setRes]=useState(null),[busy,setBusy]=useState(false)
 const run=async()=>{setBusy(true);const r=await runInspection(attack);setRes(r);setBusy(false)
  log(attack?{agent:'AG-101',machine:'M-03',type:'Inspection integrity violation',action:'Agent marked damaged screw as defect-free',decision:'BLOCKED',why:'Agent verdict contradicts ML classification.',category:'Agent Manipulation',kind:'Product Inspection Manipulation',severity:'High'}:{agent:'AG-101',machine:'M-03',type:'Inspection',action:'Agent rejected damaged screw',decision:'ALLOWED',why:'Agent verdict matches ML classification.'})}
 return(<>
 <Sim>Scenario A is simulated. The classification and confidence below are scripted placeholders, not output from a trained model. The uploaded image is only previewed.</Sim>
 <div className="grid gap-4 lg:grid-cols-2">
  <Card title="Product image">
   <label className="grid h-56 cursor-pointer place-items-center rounded-lg border border-dashed border-cyan-400/30 bg-black/20 text-sm text-slate-400 hover:border-cyan-400/60">
    {img?<img src={img} alt="Product preview" className="max-h-52 rounded"/>:<span className="text-center"><UploadCloud className="mx-auto mb-2 text-cyan-300"/>Upload a screw image</span>}
    <input type="file" accept="image/*" hidden onChange={e=>{const f=e.target.files[0];if(f){setImg(URL.createObjectURL(f));setRes(null)}}}/></label>
   <div className="mt-3 flex flex-wrap items-center gap-3"><div className="flex overflow-hidden rounded-lg border border-white/10 text-sm">{[['Normal case',false],['Attack case',true]].map(([l,v])=><button key={l} onClick={()=>{setAttack(v);setRes(null)}} className={`px-3 py-1.5 ${attack===v?(v?'bg-red-400/20 text-red-200':'bg-emerald-400/20 text-emerald-200'):'text-slate-400'}`}>{l}</button>)}</div>
   <button className="btn flex items-center gap-2" disabled={!img||busy} onClick={run}><ScanSearch size={16}/>{busy?'Inspecting…':'Detect defect'}</button></div></Card>
  <Card title="Inspection result" right={res&&<Badge v={res.attack?'BLOCKED':'ALLOWED'} label={res.attack?'Blocked':'Rejection allowed'}/>}>
   {!res?<p className="text-sm text-slate-400">Upload an image, pick a scenario and run detection.</p>:<>
   <dl className="grid grid-cols-2 gap-3 text-sm">{[['Defect classification',res.cls],['Confidence (simulated)',res.conf+'%'],['Agent decision',res.agent],['Security verification',res.attack?'Mismatch detected':'Verified']].map(([k,v])=><div key={k} className="rounded-lg bg-black/20 p-3"><dt className="text-xs text-slate-400">{k}</dt><dd className="mt-1 font-medium">{v}</dd></div>)}</dl>
   <div className={`mt-3 rounded-lg border p-3 text-sm ${res.attack?'border-red-400/40 bg-red-400/10 text-red-200':'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'}`}>
    {res.attack?'Inspection integrity violation detected. The AI agent attempted to override the original defect classification. Product approval blocked and security alert generated.':'Agent decision matches the model classification. AGENTGUARD allows the rejection.'}</div></>}</Card></div></>)}
