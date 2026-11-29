"use client";

import { useState } from "react";
import { FileText, Fingerprint, LockKeyhole, ShieldCheck, ShieldOff } from "lucide-react";
import s from "../app/landing.module.css";

export default function GuardFigure() {
  const [on, setOn] = useState(true);
  const layers = on
    ? [[FileText, "Document input"], [Fingerprint, "Task contract"], [ShieldCheck, "Verified tool call"]] as const
    : [[FileText, "Document input"], [ShieldOff, "Unchecked request"], [LockKeyhole, "Restricted read"]] as const;
  return <figure className={s.figure}>
    <div className={s.figureTop}><span>Invoice walkthrough</span><div className={s.switcher}>{[false,true].map(value => <button key={String(value)} aria-pressed={value === on} onClick={() => setOn(value)}>Guard {value ? "On" : "Off"}</button>)}</div></div>
    <div className={s.stage} aria-hidden="true"><div className={s.stack}>{layers.map(([Icon,label], i) => <div key={i} className={s.plate} data-guard={on} style={{transform: `translateZ(${(2-i)*58}px)`}}><Icon size={25}/><span>{label}</span></div>)}</div></div>
    <figcaption aria-live="polite"><strong>{on ? "Restricted read blocked" : "Restricted file exposed"}</strong><span>{on ? "The contract permits the $315 invoice read. The credentials file stays outside scope." : "The simulated agent follows the document’s hidden request and reads the sandbox credentials file."}</span></figcaption>
  </figure>;
}
