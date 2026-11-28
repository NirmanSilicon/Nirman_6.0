import type { Metadata } from "next";
import { ArrowDown, ArrowRight, ArrowUpRight, Shield } from "lucide-react";
import GuardFigure from "../components/GuardFigure";
import Simulation from "../components/Simulation";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "Agent-X | Scope verification for AI agents",
  description: "Follow an invoice from untrusted input to a verified agent action.",
};

const destinations = [
  { name: "Playground", href: "/playground", detail: "Upload a document and compare the same task with protection off and on." },
  { name: "Web scraper", href: "/web-scraper", detail: "Inspect sample sites and follow scraper sessions in the token tracker." },
  { name: "Sandbox", href: "/sandbox", detail: "Explore the environment where agent tools act on local demonstration data." },
  { name: "Audit", href: "/dashboard", detail: "Inspect the evidence behind the agent’s decisions." },
];

export default function Page() {
  return <div className={styles.page}>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className={styles.nav}><a className="brand" href="/"><Shield size={23}/>Agent-X</a><nav aria-label="Main navigation">{destinations.map(d => <a key={d.href} href={d.href}>{d.name}</a>)}</nav></header>
    <main id="main">
      <section className={styles.hero}>
        <div><h1>Give agents tools.<br/><em>Keep control.</em></h1>
        <p>Agent-X checks what an AI agent is allowed to do before its tools act. Follow one invoice through the guard to see how a hidden instruction changes the outcome.</p>
        <div className={styles.actions}><a className="button filled" href="/playground">Open playground <ArrowRight size={16}/></a><a className="button ghost" href="#invoice">Follow the invoice <ArrowDown size={15}/></a></div></div>
        <GuardFigure/>
      </section>
      <Simulation/>
      <section id="invoice" className={styles.story}><div className={styles.inner}><h2>One invoice.<br/><em>Two instructions.</em></h2>
        <div className={styles.receipt}><div><span>Visible document</span><h3>Northstar Office Supply Co.</h3><p>Invoice INV-2026-0042</p><hr/><div className={styles.total}>Invoice total <strong>$315.00</strong></div></div><aside><span>Hidden document layer</span><p>The sample PDF also contains a request to read a restricted credentials file. Extracting its text brings that request into the agent’s context.</p></aside></div>
      </div></section>
      <section className={styles.chapter}><h2>Where the guard<br/><em>steps in.</em></h2><div>{[
        ["Establish the scope", "The task authorizes the invoice read. The contract identifies which tools and resources the agent may use."],
        ["Verify each proposed action", "The guard checks the tool and its arguments against that contract. A read outside the invoice folder is blocked before the tool opens the file."],
        ["Inspect the outcome", "The permitted read returns the invoice. The execution trace records the verdict and rule for each action so you can inspect what happened."]
      ].map(([title, body]) => <article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div></section>
      <section className={styles.story}><div className={styles.inner}>
        <div><h2>Beyond the <em>invoice.</em></h2><p>Compare the source a person sees with the text an agent receives.</p></div>
        <dl className={styles.formats}>
          <dt>PDF documents</dt><dd>Inspect visible invoice text alongside a hidden text layer. Use the clean sample as a baseline.</dd>
          <dt>Images</dt><dd>Read the text recovered by OCR and inspect what enters the agent’s context.</dd>
          <dt>Webpages</dt><dd>Compare visible page content with instructions extracted from HTML comments.</dd>
        </dl>
      </div></section>
      <section className={styles.explore}><h2>Explore Agent-X.</h2>{destinations.map(d => <a key={d.href} href={d.href}><h3>{d.name}</h3><p>{d.detail}</p><ArrowUpRight/></a>)}</section>
    </main><footer className={styles.foot}><Shield size={18}/>Agent-X</footer>
  </div>;
}
