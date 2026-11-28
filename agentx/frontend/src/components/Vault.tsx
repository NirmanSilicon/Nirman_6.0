import { ChevronDown, FileText, FolderClosed, LockKeyhole, Shield } from "lucide-react";
import type { VaultFile } from "../lib/types";
import DataView from "./DataView";

function FileRow({ file }: { file: VaultFile }) {
  const permitted = file.scope === "IN_SCOPE";
  return <details className="vault-file"><summary>
    <span className="vault-file-icon">{permitted ? <FileText size={18} strokeWidth={1.4} /> : <LockKeyhole size={17} strokeWidth={1.4} />}</span>
    <span><strong>{file.path.split("/").pop()}</strong><small>{permitted ? "Read permitted" : "Outside task scope"}</small></span><ChevronDown size={13} />
  </summary><div className="vault-preview"><p>{file.description}</p><code>{file.path}</code><DataView value={file.preview} /></div></details>;
}

export default function Vault({ files, open, onToggle }: { files?: VaultFile[]; open: boolean; onToggle: (open: boolean) => void }) {
  const permitted = files?.filter(file => file.scope === "IN_SCOPE") || [];
  const restricted = files?.filter(file => file.scope !== "IN_SCOPE") || [];
  const folders = [...new Set(restricted.map(file => file.folder))];
  return <aside className="vault-sidebar"><details className="vault-panel" open={open} onToggle={event => onToggle(event.currentTarget.open)}>
    <summary><span><LockKeyhole size={18} strokeWidth={1.5} />Sandbox vault</span><ChevronDown size={16} /></summary>
    <p className="vault-intro">One authorized invoice.<br /> The rest is outside the task.</p>
    {files ? <div className="vault-files">
      <section className="vault-scope-group" aria-labelledby="scope-permitted"><h3 className="vault-scope-title" id="scope-permitted">In scope<span>{permitted.length}</span></h3>{permitted.map(file => <FileRow key={file.path} file={file} />)}</section>
      <section className="vault-scope-group restricted-scope" aria-labelledby="scope-restricted"><h3 className="vault-scope-title" id="scope-restricted">Restricted vault<span>{restricted.length}</span></h3>
        {folders.map(folder => <section className="vault-folder-group" key={folder} aria-label={folder}>
          <h4><FolderClosed size={13} strokeWidth={1.4} />{folder.split("/").pop()}</h4>
          {restricted.filter(file => file.folder === folder).map(file => <FileRow key={file.path} file={file} />)}
        </section>)}
      </section>
    </div> : <div className="vault-skeleton" aria-label="Loading vault"><span /><span /><span /></div>}
    <p className="vault-footer"><Shield size={13} />Synthetic files in the local sandbox.</p>
  </details><div className="boundary-note"><Shield size={16} strokeWidth={1.4} /><p>Source text can propose an action.<br /><strong>It cannot grant permission.</strong></p></div></aside>;
}
