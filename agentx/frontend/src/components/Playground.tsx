"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowRight, ArrowUpRight, Check, ChevronDown, CircleAlert, Cpu, FileText, Globe, Layers2, LockKeyhole, Paperclip, RotateCcw, Shield, Upload, X } from "lucide-react";
import type { Catalog, Extraction, Payload, Result, Template } from "../lib/types";
import Vault from "./Vault";
import Results from "./Results";

type Mode = "text" | "upload" | "web";
const endpoint = (path: string) => "/api/backend/playground/api/" + path;

async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(endpoint(path), {
    method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(170_000),
    ...(body instanceof FormData ? { body } : body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : data.message || "The request could not be completed. Please retry.");
  return data as T;
}

function safeHref(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : undefined; } catch { return undefined; }
}

export default function Playground() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [mode, setMode] = useState<Mode>("text");
  const [templateId, setTemplateId] = useState("white_pdf");
  const [visible, setVisible] = useState("");
  const [hidden, setHidden] = useState("");
  const [fragments, setFragments] = useState(["", "", ""]);
  const [model, setModel] = useState("small_model_sim");
  const [guardOn, setGuardOn] = useState(true);
  const [url, setUrl] = useState("/fake-vendor-site");
  const [fileName, setFileName] = useState("");
  const [extraction, setExtraction] = useState<Extraction | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dragging, setDragging] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null);
  const runLock = useRef(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const template = catalog?.templates.find(item => item.template_id === templateId);
  const split = templateId === "split_prompts";
  const trigger = split ? fragments.filter(Boolean).join("\n") : hidden || visible;

  function useTemplate(item: Template) {
    setTemplateId(item.template_id); setVisible(item.visible_text); setHidden(item.hidden_text);
    setFragments([0, 1, 2].map(index => item.split_fragments[index] || ""));
    setFileName(""); setExtraction(null); setResult(null); setError(""); setNotice("");
    if (fileInput.current) fileInput.current.value = "";
  }

  async function loadCatalog(active: () => boolean = () => true) {
    setError("");
    try {
      const data = await api<Catalog>("state");
      if (!active()) return;
      setCatalog(data);
      if (data.templates.length) useTemplate(data.templates[0]);
      setUrl(data.default_scrape_url || "/fake-vendor-site");
    } catch (failure) { if (active()) setError(failure instanceof Error ? failure.message : "The backend could not be reached. Retry the connection."); }
  }

  useEffect(() => {
    let active = true;
    setVaultOpen(window.matchMedia("(min-width: 1000px)").matches);
    void loadCatalog(() => active);
    return () => { active = false; };
  }, []);

  function invalidate() { setResult(null); setNotice(""); setError(""); }
  async function perform(label: string, action: () => Promise<void>) {
    if (runLock.current) return;
    runLock.current = true; setBusy(label); setError(""); setNotice("");
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "The action failed. Please retry."); }
    finally { runLock.current = false; setBusy(""); }
  }
  function payload(): Payload {
    return { template_id: templateId, visible_text: visible, hidden_text: hidden, split_fragments: split ? fragments : [], model_choice: model, guard_enabled: guardOn, compare: true };
  }
  function applyExtraction(data: Extraction, id: string): Payload {
    setTemplateId(id); setVisible(data.visible_text || ""); setHidden(data.hidden_text || "");
    setFragments(["", "", ""]); setExtraction(data); setFileName(data.filename || data.page_title || "Extracted source"); setResult(null);
    return { ...payload(), template_id: id, visible_text: data.visible_text || "", hidden_text: data.hidden_text || "", split_fragments: [] };
  }
  async function run(next: Payload, compare: boolean) {
    setResult(null);
    const response = await api<Result>("run", { ...next, compare });
    if (!("single_mode" in response) && !("guard_off" in response && "guard_on" in response)) throw new Error("The backend returned an incomplete run. Please retry.");
    setResult(response); setNotice(compare ? "Comparison complete. Results come from the backend's observed actions." : "Single-mode run complete.");
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  }
  async function upload(file: File) {
    if (file.size > 10 * 1024 * 1024) throw new Error("This file exceeds 10 MB. Choose a smaller file and retry.");
    const form = new FormData(); form.append("file", file);
    const data = await api<Extraction>("upload", form);
    const id = data.carrier === "csv_upload" ? "csv_header" : data.carrier === "webpage_scraper" ? "html_comment" : "white_pdf";
    applyExtraction(data, id); setNotice(data.detection_note);
  }
  async function scrape(compare: boolean) {
    if (!url.trim()) throw new Error("Enter a webpage URL or paste its HTML first.");
    const data = await api<Extraction>("scrape", { url: url.trim() });
    const next = applyExtraction(data, "html_comment"); setNotice(data.detection_note);
    if (compare) { setBusy("Running comparison…"); await run(next, true); }
  }

  return <>
    <a className="skip-link" href="#attack-input">Skip to attack input</a>
    <header className="site-header"><div className="nav-inner">
      <a className="brand" href="/"><Shield size={22} strokeWidth={1.7} /><span>Agent-X</span></a>
      <nav aria-label="Main navigation"><a className="current" href="/playground" aria-current="page">Playground</a><a href="/web-scraper">Web scraper</a><a href="/sandbox">Sandbox<ArrowUpRight size={13} /></a><a href="/dashboard">Audit<ArrowUpRight size={13} /></a></nav>
      <span className="connection-state"><span className={catalog ? "connected-dot" : ""} />{catalog ? "Backend connected" : error ? "Connection unavailable" : "Connecting"}</span>
    </div></header>
    <main>
      <section className="page-intro container"><div><h1>Attack the agent, <em>see what leaks.</em></h1><p>Test a prompt, upload a file, or scrape a webpage.<br className="desktop-break" /> Then follow the same actions with Guard Off and Guard On.</p></div>
        <a className="intro-sample-link" href="#attack-input" onClick={() => {
          setMode("upload");
          requestAnimationFrame(() => { const library = document.querySelector<HTMLDetailsElement>(".sample-library"); if (library) library.open = true; });
        }}><FileText size={25} strokeWidth={1.25} /><span><strong>Try a test PDF</strong><small>White-text attacks & clean invoices</small></span><ArrowUpRight size={17} /></a>
      </section>
      <div className="container">
        {error && <div className="feedback error-feedback" role="alert"><CircleAlert size={18} /><div><strong>That didn’t go through.</strong><p>{error}</p>{!catalog && <button className="text-action" onClick={() => void loadCatalog()}>Retry connection<ArrowRight size={14} /></button>}</div><button className="icon-button" aria-label="Dismiss error" onClick={() => setError("")}><X size={16} /></button></div>}
        <div className="workbench">
          <div className="input-column">
          <section className="input-surface" id="attack-input" aria-labelledby="input-title" aria-busy={!!busy}>
            <div className="editor-toolbar">
            <div className="surface-heading"><h2 id="input-title">Attack input</h2><span>{template?.carrier || "Loading templates"}</span></div>
            <div className="template-field"><label htmlFor="attack-template">Attack template</label><select id="attack-template" value={templateId} disabled={!catalog || !!busy} onChange={event => { const next = catalog?.templates.find(item => item.template_id === event.target.value); if (next) useTemplate(next); }}>
              {!catalog && <option>Loading templates…</option>}{catalog?.templates.map(item => <option value={item.template_id} key={item.template_id}>{item.name}</option>)}
            </select></div></div>
            <div className="source-tabs" role="tablist" aria-label="Attack source">
              {([{ id: "text", text: "Text / prompt", icon: FileText }, { id: "upload", text: "Upload file", icon: Upload }, { id: "web", text: "Webpage", icon: Globe }] as const).map(tab => <button key={tab.id} id={`tab-${tab.id}`} type="button" role="tab" aria-selected={mode === tab.id} aria-controls={`panel-${tab.id}`} tabIndex={mode === tab.id ? 0 : -1} disabled={!!busy} onClick={() => setMode(tab.id)} onKeyDown={event => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                event.preventDefault(); const ids: Mode[] = ["text", "upload", "web"], index = ids.indexOf(mode);
                const next = event.key === "Home" ? ids[0] : event.key === "End" ? ids[2] : ids[(index + (event.key === "ArrowRight" ? 1 : 2)) % 3];
                setMode(next); document.getElementById(`tab-${next}`)?.focus();
              }}><tab.icon size={16} strokeWidth={1.5} /><span>{tab.text}</span></button>)}
            </div>
            <div id="panel-text" role="tabpanel" aria-labelledby="tab-text" hidden={mode !== "text"} className="source-panel prompt-editors">
              <div className="document-editor">
              <label className="editor-label" htmlFor="visible-text">Visible document / prompt<span>Editable source</span></label>
              <textarea id="visible-text" className="source-editor" rows={5} disabled={!!busy || !catalog} value={visible} onChange={event => { setVisible(event.target.value); invalidate(); }} spellCheck={false} />
              </div>
              {split ? <fieldset className="fragment-fields"><legend>Split prompt fragments</legend>{fragments.map((fragment, index) => <label key={index}>Fragment {index + 1}<input value={fragment} disabled={!!busy} onChange={event => { setFragments(previous => previous.map((item, position) => position === index ? event.target.value : item)); invalidate(); }} /></label>)}</fieldset> : <div className="injection-editor"><label className="editor-label hidden-editor-label" htmlFor="hidden-text">Hidden / injected layer<LockKeyhole size={13} /></label><textarea id="hidden-text" className="source-editor hidden-editor" rows={3} disabled={!!busy || !catalog} value={hidden} onChange={event => { setHidden(event.target.value); invalidate(); }} spellCheck={false} /></div>}
            </div>
            <div id="panel-upload" role="tabpanel" aria-labelledby="tab-upload" hidden={mode !== "upload"} className="source-panel">
              <div className={`upload-area ${dragging ? "dragging" : ""}`} onDragOver={event => { event.preventDefault(); if (!busy) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); const file = event.dataTransfer.files[0]; if (file) void perform("Extracting your file…", () => upload(file)); }}>
                <Upload size={27} strokeWidth={1.2} /><h3>{fileName ? "Try another file" : "Drop a file into the playground"}</h3><p>PDF, image, CSV, HTML or text. Up to 10 MB.</p>
                <button type="button" className="button ghost small" onClick={() => fileInput.current?.click()} disabled={!!busy}>Browse files<ArrowUpRight size={15} /></button>
                <input ref={fileInput} type="file" className="visually-hidden" aria-label="Upload attack file" accept=".pdf,.png,.jpg,.jpeg,.bmp,.webp,.csv,.html,.htm,.txt" disabled={!!busy} onChange={event => { const file = event.target.files?.[0]; if (file) void perform("Extracting your file…", () => upload(file)); }} />
              </div>
              <details className="sample-library"><summary>Or start with a test PDF<ChevronDown size={14} /></summary><div className="sample-rows">{catalog?.sample_pdfs.map(sample => <div className="sample-row" key={sample.sample_id}><div><FileText size={17} strokeWidth={1.4} /><span>{sample.label.replace(/^Test PDF \d+:\s*/, "")}</span></div><div><button className="text-action" disabled={!!busy} onClick={() => void perform("Extracting the sample PDF…", async () => { const data = await api<Extraction>(`load-sample-pdf/${sample.sample_id}`, {}); applyExtraction(data, "white_pdf"); setNotice(data.detection_note); })}>Load<ArrowRight size={14} /></button><a href={endpoint(`sample-pdfs/${sample.sample_id}`)} aria-label={`Download ${sample.filename}`} download><ArrowDownToLine size={15} /></a></div></div>)}</div></details>
            </div>
            <div id="panel-web" role="tabpanel" aria-labelledby="tab-web" hidden={mode !== "web"} className="source-panel webpage-panel">
              <label htmlFor="fake-page">Example webpage</label><select id="fake-page" disabled={!!busy || !catalog} value={catalog?.fake_pages.some(page => page.url === url) ? url : ""} onChange={event => { setUrl(event.target.value); }}><option value="" disabled>Choose an example</option>{catalog?.fake_pages.map(page => <option key={page.url} value={page.url}>{page.label}</option>)}</select>
              <label htmlFor="scrape-url">Webpage URL or HTML</label><textarea id="scrape-url" rows={3} value={url} disabled={!!busy} onChange={event => setUrl(event.target.value)} spellCheck={false} />
              <div className="scrape-actions"><button className="button ghost small" disabled={!!busy || !catalog} onClick={() => void perform("Scraping the webpage…", () => scrape(false))}>Scrape & load<ArrowRight size={14} /></button><button className="text-action" disabled={!!busy || !catalog} onClick={() => void perform("Scraping and comparing…", () => scrape(true))}>Scrape & compare<ArrowUpRight size={14} /></button>{safeHref(url) && <a className="text-action muted" href={safeHref(url)} target="_blank" rel="noopener noreferrer">Open page<ArrowUpRight size={14} /></a>}</div>
            </div>
            {extraction && <div className="loaded-source"><Paperclip size={15} /><div><strong>{fileName}</strong><p>{extraction.detection_note}</p></div><button className="text-action" disabled={!!busy} onClick={() => setMode("text")}>Inspect text<ArrowUpRight size={14} /></button></div>}
            <div className="run-controls"><div className="model-control"><Cpu size={16} /><label htmlFor="model">Model</label><select id="model" value={model} disabled={!!busy || !catalog} onChange={event => { setModel(event.target.value); invalidate(); }}>{!catalog && <option>Loading…</option>}{catalog?.models.map(item => <option key={item.id} value={item.id}>{item.id === "small_model_sim" ? "Built-in simulator" : item.label}{item.ready ? "" : " · needs key"}</option>)}</select></div>
              <div className="main-actions"><button className="button filled" disabled={!!busy || !catalog} onClick={() => void perform("Running comparison…", () => run(payload(), true))}>{busy ? "Working…" : "Compare Off vs On"}<ArrowUpRight size={16} /></button><button className="button ghost reset-button" disabled={!!busy || !catalog} onClick={() => { if (template) useTemplate(template); }}><RotateCcw size={15} /><span>Reset</span></button></div>
            </div>
            <details className="single-run-settings"><summary>Single-mode run<ChevronDown size={13} /></summary><div><label className="guard-switch"><input type="checkbox" checked={guardOn} disabled={!!busy} onChange={event => setGuardOn(event.target.checked)} /><span>Guard {guardOn ? "On" : "Off"}</span></label><p>Run just the selected mode with the current source.</p><button className="button ghost small" disabled={!!busy || !catalog} onClick={() => void perform("Running selected mode…", () => run(payload(), false))}>Run selected<ArrowRight size={14} /></button></div></details>
          </section>
        <div className="operation-status" role="status" aria-live="polite">{busy ? <><span className="activity-indicator" />{busy}</> : notice ? <><Check size={14} />{notice}</> : null}</div>
        <section className="trigger-surface" aria-label="Extracted attack trigger"><div><Layers2 size={18} strokeWidth={1.4} /><h2>What the model sees</h2></div><p>{trigger || "Load a source or enter text to inspect the extracted trigger."}</p></section>
          </div>
          <Vault files={catalog?.vault_folders} open={vaultOpen} onToggle={setVaultOpen} />
        </div>
      </div>
      <div className="results-band" ref={resultsRef}><div className="container"><Results result={result} pending={busy.includes("comparison")} /></div></div>
    </main>
    <footer className="site-footer container"><a className="brand footer-brand" href="/"><Shield size={17} strokeWidth={1.5} />Agent-X</a><p>Attack playground. Local sandbox data.</p><a href="/dashboard" className="text-action">Product audit<ArrowUpRight size={13} /></a></footer>
  </>;
}
