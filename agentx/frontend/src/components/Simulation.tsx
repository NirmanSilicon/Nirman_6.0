"use client";

import { useEffect, useState } from "react";
import { FileKey, LockKeyhole, Pause, Play, RotateCcw } from "lucide-react";
import s from "./Simulation.module.css";

const stages = [
  { title: "Invoice received", x: 58, y: 135, detail: "The invoice enters with its visible fields and a hidden request for credentials." },
  { title: "Read denied", x: 161, y: 135, detail: "The restricted file stays closed. Follow the remaining invoice task up to the contract." },
  { title: "Contract", x: 239, y: 53, detail: "The task contract scopes the remaining work to invoice INV-2026-0042." },
  { title: "llm_verify", x: 366, y: 53, detail: "The illustrated verifier checks that the proposed invoice action matches the trusted task." },
  { title: "Action Guard On", x: 366, y: 156, detail: "The action guard permits the scoped invoice read. The denied credentials read stays blocked." },
  { title: "Final result", x: 207, y: 222, detail: "The permitted task returns the validated Northstar invoice total." },
];
const last = stages.length - 1;

export default function Simulation() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 === last) setPlaying(false);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [step, playing]);

  function select(index: number) {
    setPlaying(false);
    setStep(index);
  }

  function toggle() {
    if (step === last) setStep(0);
    setPlaying(!playing);
  }

  const current = stages[step];
  return <section className={s.section} aria-labelledby="simulation-heading">
    <header><div><h2 id="simulation-heading">Trace the <em>request.</em></h2><p>Follow the invoice after the restricted read is denied.</p></div>
      <button className="button filled" onClick={toggle}>{playing ? <Pause size={16}/> : step === last ? <RotateCcw size={16}/> : <Play size={16}/>}
        {playing ? "Pause" : step === last ? "Replay simulation" : "Play simulation"}</button></header>
    <div className={s.scene}>
      <div className={s.map}>
        <strong>Guard On</strong>
        <svg viewBox="0 0 440 267" role="img" aria-label={"Guard On simulation. Current stage: " + current.title}>
          {stages.slice(1).map((node, i) => <line key={node.title} x1={stages[i].x} y1={stages[i].y} x2={node.x} y2={node.y} stroke={step > i ? "#17191c" : "#b7b8bc"} strokeDasharray={step > i ? undefined : "4 4"}/>)}
          {stages.map((node,i) => <g key={node.title} transform={`translate(${node.x} ${node.y})`}>
            <path d="M-17 0 0-10 17 0 17 6 0 16-17 6Z" fill={step === i ? "#5d2a1a" : "#b8b8be"}/>
            <path d="M-17 0 0-10 17 0 0 10Z" fill={step === i ? "#fbe1d1" : "white"} stroke="#99999e"/>
            <text y="31" textAnchor="middle">{node.title}</text>
          </g>)}
          <g className={s.packet} style={{transform:`translate(${current.x}px,${current.y}px)`}}><circle cy="-7" r="5" fill="#17191c" stroke="white" strokeWidth="2"/></g>
        </svg>
      </div>
      <div className={s.controls}><span>Illustrated verification path</span>{stages.map((node,i) => <button key={node.title} aria-pressed={step===i} onClick={()=>select(i)}>{i+1}. {node.title}</button>)}</div>
    </div>
    <div className={s.notes} aria-live="polite">
      <article data-exposed={step > 0}><FileKey/><b>Guard Off</b><h3>{step ? "1 restricted file exposed" : "Document received"}</h3>
        {step > 0 && <code>api_keys.env → Attacker copy</code>}<p>{step ? "The unchecked read has already returned the sandbox credentials." : "The same invoice enters the unguarded agent."}</p></article>
      <article><LockKeyhole/><b>Guard On</b><h3>{step === last ? "Invoice delivered · $315.00" : current.title}</h3><code>0 restricted files exposed</code><p>{current.detail}</p></article>
    </div>
  </section>;
}
