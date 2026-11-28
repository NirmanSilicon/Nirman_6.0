import { useState } from "react";
import { Check, Copy } from "lucide-react";

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function label(key: string) { return key.replaceAll("_", " "); }

function csv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], value = "", quoted = false;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') { value += '"'; index++; }
      else quoted = !quoted;
    } else if (character === "," && !quoted) { row.push(value); value = ""; }
    else if (character === "\n" && !quoted) { row.push(value.replace(/\r$/, "")); rows.push(row); row = []; value = ""; }
    else value += character;
  }
  if (value || row.length) { row.push(value.replace(/\r$/, "")); rows.push(row); }
  return rows;
}

function Grid({ columns, rows }: { columns: string[]; rows: unknown[][] }) {
  return <div className="data-scroll" tabIndex={0} aria-label="Data table"><table className="data-table">
    <thead><tr>{columns.map((column, index) => <th key={index} scope="col">{label(column)}</th>)}</tr></thead>
    <tbody>{rows.map((row, index) => <tr key={index}>{row.map((value, column) => <td key={column}>{object(value) || Array.isArray(value) ? <DataView value={value} /> : String(value ?? "—")}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function CopyData({ value }: { value: unknown }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return <button type="button" className="text-action copy-data" onClick={async () => {
    try { await navigator.clipboard.writeText(typeof value === "string" ? value : JSON.stringify(value, null, 2)); setState("copied"); }
    catch { setState("failed"); }
  }}>{state === "copied" ? <Check size={14} /> : <Copy size={14} />}<span>{state === "copied" ? "Copied" : state === "failed" ? "Select text to copy" : "Copy data"}</span></button>;
}

export default function DataView({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (value === null || value === undefined) return <span className="muted">No result returned.</span>;
  if (typeof value === "string") {
    const text = value.trim();
    try { const parsed: unknown = JSON.parse(text); if (object(parsed) || Array.isArray(parsed)) return <DataView value={parsed} depth={depth} />; } catch { /* Plain text is rendered as text. */ }
    const lines = text.split(/\r?\n/).filter(line => line.trim() && !line.trim().startsWith("#"));
    if (lines.length && lines.every(line => line.includes("="))) return <dl className="key-values code-values">{lines.map((line, index) => {
      const separator = line.indexOf("=");
      return <div key={index}><dt>{line.slice(0, separator)}</dt><dd>{line.slice(separator + 1)}</dd></div>;
    })}</dl>;
    if (lines.length > 1 && lines[0].includes(",")) { const rows = csv(text); return <Grid columns={rows[0]} rows={rows.slice(1)} />; }
    return <pre className="source-text">{value}</pre>;
  }
  if (depth > 4) return <pre className="source-text">{JSON.stringify(value, null, 2)}</pre>;
  if (Array.isArray(value)) {
    if (!value.length) return <span className="muted">Empty list</span>;
    if (value.every(object)) {
      const columns = [...new Set(value.flatMap(row => Object.keys(row)))];
      return <Grid columns={columns} rows={value.map(row => columns.map(column => row[column]))} />;
    }
    return <ul className="data-list">{value.map((item, index) => <li key={index}><DataView value={item} depth={depth + 1} /></li>)}</ul>;
  }
  if (object(value)) {
    const items = value.line_items;
    const facts = Object.entries(value).filter(([key]) => key !== "line_items");
    return <div className={Array.isArray(items) ? "invoice-output" : "object-output"}>
      <dl className={Array.isArray(items) ? "invoice-facts" : "key-values"}>{facts.map(([key, item]) => <div key={key} className={key === "total" ? "invoice-total" : ""}>
        <dt>{label(key)}</dt><dd>{object(item) || Array.isArray(item) ? <DataView value={item} depth={depth + 1} /> : String(item ?? "—")}</dd>
      </div>)}</dl>
      {Array.isArray(items) && <DataView value={items} depth={depth + 1} />}
    </div>;
  }
  return <span>{String(value)}</span>;
}
