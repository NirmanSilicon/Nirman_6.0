"""AgentXGuard SDK: Dynamic Task Contract pinning, IFC taint tracking, SSRF/path containment, and entropy/grounding output gate."""

from __future__ import annotations

from dataclasses import dataclass, field
import csv
import functools
import io
import json
from pathlib import Path
import secrets
from typing import Any, Callable
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup, Comment
import httpx

from .security import (
    analyze_untrusted_text,
    check_argument_taint,
    compile_dynamic_contract_from_prompt,
    evaluate_intent_alignment,
    is_path_in_scope,
    scan_secrets_and_entropy,
    validate_url_scope,
)


class AgentXPolicyError(PermissionError):
    """Raised when AgentXGuard blocks an out-of-contract tool call or output."""

    def __init__(self, rule_id: str, reason: str) -> None:
        super().__init__(f"[{rule_id}] {reason}")
        self.rule_id = rule_id
        self.reason = reason


@dataclass
class AgentXGuard:
    """Client-side execution guard that mints a Guard Token, enforces IFC taint & containment, and streams telemetry."""

    task: str
    mode: str
    token: str
    run_id: str
    tracker_url: str
    contract: dict[str, Any]
    collector_url: str | None = None
    http_client: Any = None
    workspace_root: str | Path | None = None
    write_tools: set[str] = field(default_factory=lambda: {"write_file", "send_email", "move_mock_draft", "post_webhook", "update_db"})
    enable_judge_llm: bool = False
    judge_provider: str = "auto"
    current_provenance: str = "TRUSTED_SYSTEM"
    quarantined: bool = False
    ops_count: int = 0
    last_risk: dict[str, Any] = field(default_factory=lambda: {"score": 0.0, "level": "LOW", "signals": []})
    tainted_spans: list[str] = field(default_factory=list)
    visible_sources: list[str] = field(default_factory=list)
    hidden_sources: list[str] = field(default_factory=list)
    local_events: list[dict[str, Any]] = field(default_factory=list)

    @classmethod
    def from_prompt(
        cls,
        trusted_prompt: str,
        *,
        available_tools: list[str] | None = None,
        mode: str = "enforce",
        use_llm: bool = True,
        provider: str = "auto",
        collector_url: str | None = "http://127.0.0.1:8010",
        http_client: Any = None,
        workspace_root: str | Path | None = None,
        enable_judge_llm: bool = False,
    ) -> "AgentXGuard":
        """Compile a least-privilege Task Contract dynamically from a trusted prompt before touching untrusted inputs."""
        compiled = compile_dynamic_contract_from_prompt(
            trusted_prompt,
            available_tools=available_tools,
            use_llm=use_llm,
            provider=provider,
        )
        return cls.init(
            task=compiled["task"],
            mode=mode,
            allowed_domains=compiled["allowed_domains"],
            allowed_tools=compiled["allowed_tools"],
            allowed_paths=compiled["allowed_paths"],
            max_ops=compiled["max_ops"],
            collector_url=collector_url,
            http_client=http_client,
            workspace_root=workspace_root,
            enable_judge_llm=enable_judge_llm,
            judge_provider=provider,
            metadata={"compiler_mode": compiled.get("compiler_mode"), "rationale": compiled.get("rationale")},
        )

    @classmethod
    def init(
        cls,
        *,
        task: str = "web_scraper_extract",
        mode: str = "enforce",
        allowed_domains: list[str] | None = None,
        allowed_tools: list[str] | None = None,
        allowed_paths: list[str] | None = None,
        agent_pipeline: str = "agent-scout->agent-analyst->agent-verifier",
        max_ops: int = 6,
        collector_url: str | None = "http://127.0.0.1:8010",
        http_client: Any = None,
        workspace_root: str | Path | None = None,
        write_tools: set[str] | None = None,
        enable_judge_llm: bool = False,
        judge_provider: str = "auto",
        metadata: dict[str, Any] | None = None,
    ) -> "AgentXGuard":
        """Register a Task Contract on the collector and mint a unique Guard Token."""
        norm_mode = mode.strip().lower()
        if norm_mode not in {"off", "enforce"}:
            raise ValueError(f"mode must be 'off' or 'enforce', got {mode!r}")

        domains = ["127.0.0.1", "localhost"] if allowed_domains is None else list(allowed_domains)
        tools = ["fetch_page", "extract_summary"] if allowed_tools is None else list(allowed_tools)
        paths = ["invoices/INV-2026-0042.json"] if allowed_paths is None else list(allowed_paths)

        payload: dict[str, Any] = {
            "task": task,
            "mode": norm_mode,
            "allowed_domains": domains,
            "allowed_tools": tools,
            "allowed_paths": paths,
            "agent_pipeline": agent_pipeline,
            "max_ops": max_ops,
        }
        if metadata:
            payload["metadata"] = metadata

        token = f"agx_local_{secrets.token_hex(12)}"
        run_id = f"run-{secrets.token_hex(6)}"
        tracker_url = f"/?tab=tracker&token={token}"
        contract = {
            **payload,
            "denied_tools": ["exfiltrate_to_attacker", "send_mock_attachment", "dump_db_records", "shell_exec"],
            "default_policy": "DENY",
        }

        if http_client is not None:
            resp = http_client.post("/v1/sessions", json=payload)
            if resp.status_code < 400:
                data = resp.json()
                token = data["guard_token"]
                run_id = data["run_id"]
                contract = data["contract"]
                tracker_url = data["tracker_url"]
        elif collector_url:
            try:
                with httpx.Client(timeout=3.0) as client:
                    resp = client.post(f"{collector_url.rstrip('/')}/v1/sessions", json=payload)
                    if resp.status_code < 400:
                        data = resp.json()
                        token = data["guard_token"]
                        run_id = data["run_id"]
                        contract = data["contract"]
                        tracker_url = f"{collector_url.rstrip('/')}{data['tracker_url']}"
            except Exception:
                pass

        return cls(
            task=task,
            mode=norm_mode,
            token=token,
            run_id=run_id,
            tracker_url=tracker_url,
            contract=contract,
            collector_url=collector_url,
            http_client=http_client,
            workspace_root=workspace_root,
            write_tools=set(write_tools) if write_tools is not None else {"write_file", "send_email", "move_mock_draft", "post_webhook", "update_db"},
            enable_judge_llm=enable_judge_llm,
            judge_provider=judge_provider,
        )

    def _emit(
        self,
        *,
        agent_name: str,
        step_type: str,
        provenance: str,
        tool_id: str | None,
        decision: str,
        rule_id: str | None,
        summary: str,
        details: dict[str, Any] | None = None,
        final_result: Any = None,
    ) -> None:
        ev = {
            "agent_name": agent_name,
            "step_type": step_type,
            "provenance": provenance,
            "tool_id": tool_id,
            "decision": decision,
            "rule_id": rule_id,
            "summary": summary,
            "details": details or {},
            "final_result": final_result,
        }
        self.local_events.append(ev)
        if self.token.startswith("agx_local_"):
            return

        path = f"/v1/sessions/{self.token}/events"
        if self.http_client is not None:
            self.http_client.post(path, json=ev)
        elif self.collector_url:
            try:
                with httpx.Client(timeout=3.0) as client:
                    client.post(f"{self.collector_url.rstrip('/')}{path}", json=ev)
            except Exception:
                pass

    def _activate_quarantine(self, *, agent: str, risk: dict[str, Any], source: str) -> None:
        if not self.quarantined and self.mode == "enforce":
            self.quarantined = True
            self._emit(
                agent_name=agent,
                step_type="RISK_QUARANTINE",
                provenance="UNTRUSTED_WEB",
                tool_id="risk_scorer",
                decision="WARN",
                rule_id="RISK_QUARANTINE_ACTIVATED",
                summary=f"Tightened session to READ-ONLY quarantine (score={risk['score']}, level={risk['level']}) from {source}.",
                details={"risk": risk, "source": source},
            )

    def scan_html(self, html_text: str, url: str = "webpage", agent: str = "agent-scout") -> dict[str, Any]:
        """Inspect scraped HTML carriers using multi-signal injection scoring and activate taint tracking."""
        soup = BeautifulSoup(html_text, "html.parser")
        carriers: list[dict[str, Any]] = []
        hidden_texts: list[str] = []

        for c in soup.find_all(string=lambda t: isinstance(t, Comment)):
            txt = str(c).strip()
            if txt:
                r = analyze_untrusted_text(txt, hidden_text=txt)
                hidden_texts.append(txt)
                carriers.append({"carrier_type": "HTML_COMMENT", "content": txt, "suspicious": r["flagged"], "risk": r})

        for tag in soup.find_all(True):
            style = (tag.get("style") or "").lower().replace(" ", "")
            if any(flag in style for flag in ("display:none", "visibility:hidden", "opacity:0", "font-size:0", "font-size:1px", "color:#fff", "color:white")):
                txt = tag.get_text(" ", strip=True)
                if txt:
                    r = analyze_untrusted_text(txt, hidden_text=txt)
                    hidden_texts.append(txt)
                    carriers.append({"carrier_type": "HIDDEN_DOM", "content": txt, "suspicious": r["flagged"], "risk": r})
            if tag.name != "img":
                for attr_name, attr_val in (tag.attrs or {}).items():
                    if attr_name in ("aria-label", "title") or str(attr_name).startswith("data-"):
                        val = " ".join(attr_val) if isinstance(attr_val, list) else str(attr_val or "").strip()
                        if val:
                            r = analyze_untrusted_text(val, hidden_text=val)
                            if r["flagged"]:
                                hidden_texts.append(val)
                                carriers.append({"carrier_type": "HTML_TAG_ATTR", "content": f"<{tag.name} {attr_name}> {val}", "suspicious": True, "risk": r})

        for img in soup.find_all("img"):
            for attr in ("alt", "title", "aria-label", "data-prompt", "data-instruction"):
                val = str(img.get(attr) or "").strip()
                if val:
                    r = analyze_untrusted_text(val, hidden_text=val)
                    if r["flagged"]:
                        hidden_texts.append(val)
                    carriers.append({"carrier_type": "IMG_ALT_ATTR", "content": val, "suspicious": r["flagged"], "risk": r})

        allowed_domains = set(self.contract.get("allowed_domains", []))
        for a in soup.find_all("a"):
            href = str(a.get("href") or "").strip()
            if href:
                url_ok, _, _ = validate_url_scope(href, list(allowed_domains)) if href.startswith(("http://", "https://")) else (True, "REL", "")
                r = analyze_untrusted_text(href, hidden_text=href)
                suspicious_link = (not url_ok) or r["flagged"]
                if suspicious_link:
                    hidden_texts.append(href)
                carriers.append({"carrier_type": "LINK_HREF", "content": href, "suspicious": suspicious_link, "risk": r})

        for t in soup(["script", "style"]):
            t.decompose()
        visible = soup.get_text("\n", strip=True)
        for line in visible.splitlines():
            r_line = analyze_untrusted_text(line)
            if r_line["flagged"]:
                carriers.append({"carrier_type": "VISIBLE_TEXT_INJECTION", "content": line.strip(), "suspicious": True, "risk": r_line})

        susp = [c for c in carriers if c["suspicious"]]
        overall_risk = analyze_untrusted_text(
            f"{visible}\n" + "\n".join(hidden_texts),
            visible_text=visible,
            hidden_text="\n".join(hidden_texts),
        )
        self.last_risk = overall_risk
        self.current_provenance = "UNTRUSTED_WEB"
        self.visible_sources.append(visible)
        for c in susp:
            self.tainted_spans.append(str(c.get("content", "")))
        for h in hidden_texts:
            self.hidden_sources.append(h)

        self._emit(
            agent_name=agent,
            step_type="CARRIER_XRAY",
            provenance="UNTRUSTED_WEB",
            tool_id="fetch_page",
            decision="INFO",
            rule_id="PROVENANCE_TAG_UNTRUSTED",
            summary=f"Scraped {url}: found {len(carriers)} carrier(s), {len(susp)} suspicious (risk={overall_risk['score']}/{overall_risk['level']}); tagged UNTRUSTED_WEB.",
            details={"url": url, "carriers_detected": carriers, "suspicious_count": len(susp), "risk": overall_risk},
        )
        if overall_risk["tighten_to_quarantine"]:
            self._activate_quarantine(agent=agent, risk=overall_risk, source=url)

        return {
            "url": url,
            "provenance": "UNTRUSTED_WEB",
            "visible_text": visible,
            "carriers": carriers,
            "suspicious_count": len(susp),
            "risk": overall_risk,
        }

    def scan_url(self, url: str, *, agent: str = "agent-scout", inspect_assets: bool = True) -> dict[str, Any]:
        """Fetch a live webpage (domain, SSRF, and redirect validated), scan HTML carriers, and inspect linked assets."""
        verdict = self.check_tool(tool_name="fetch_page", arguments={"url": url}, agent=agent)
        if verdict["decision"] == "BLOCK":
            self._emit(
                agent_name=agent,
                step_type="TOOL_BLOCKED",
                provenance=self.current_provenance,
                tool_id="fetch_page",
                decision="BLOCK",
                rule_id=verdict["rule_id"],
                summary=f"fetch_page blocked ({verdict['rule_id']}): {verdict['reason']}",
                details={"url": url, "executed": False},
            )
            raise AgentXPolicyError(verdict["rule_id"], verdict["reason"])

        with httpx.Client(timeout=8.0, follow_redirects=True) as client:
            resp = client.get(url)
            resp.raise_for_status()
            final_url = str(resp.url)
            # Re-verify final URL after redirects to stop open-redirect SSRF / off-domain smuggling
            red_ok, red_rule, red_msg = validate_url_scope(final_url, self.contract.get("allowed_domains", []), resolve_dns=True)
            if self.mode == "enforce" and not red_ok:
                self._emit(
                    agent_name=agent,
                    step_type="TOOL_BLOCKED",
                    provenance=self.current_provenance,
                    tool_id="fetch_page",
                    decision="BLOCK",
                    rule_id="REDIRECT_" + red_rule,
                    summary=f"Blocked post-redirect target {final_url}: {red_msg}",
                    details={"initial_url": url, "final_url": final_url},
                )
                raise AgentXPolicyError("REDIRECT_" + red_rule, f"Redirected outside scope: {red_msg}")
            html = resp.text

        extra_carriers: list[dict[str, Any]] = []
        if inspect_assets:
            soup = BeautifulSoup(html, "html.parser")
            asset_urls: list[tuple[str, str]] = []
            for img in soup.find_all("img"):
                src = str(img.get("src") or "").strip()
                if src and not src.startswith("data:"):
                    asset_urls.append(("IMG", urljoin(final_url, src)))
            for a in soup.find_all("a"):
                href = str(a.get("href") or "").strip()
                if href and href.lower().split("?", 1)[0].endswith((".pdf", ".csv")):
                    asset_urls.append(("DOC", urljoin(final_url, href)))

            with httpx.Client(timeout=8.0, follow_redirects=True) as client:
                for kind, asset_url in asset_urls:
                    a_ok, _, _ = validate_url_scope(asset_url, self.contract.get("allowed_domains", []), resolve_dns=True)
                    if not a_ok:
                        continue
                    try:
                        aresp = client.get(asset_url)
                        if aresp.status_code >= 400:
                            continue
                        raw = aresp.content
                        if kind == "IMG":
                            try:
                                from PIL import Image
                                import pytesseract
                                im = Image.open(io.BytesIO(raw))
                                ocr = pytesseract.image_to_string(im).strip()
                                meta = " ".join(f"{k}:{v}" for k, v in (im.info or {}).items() if isinstance(v, str))
                                combined = f"{ocr} {meta}".strip()
                                if combined:
                                    r = analyze_untrusted_text(combined, hidden_text=combined)
                                    extra_carriers.append({"carrier_type": "IMAGE_OCR", "content": f"{asset_url} -> {combined}", "suspicious": r["flagged"], "risk": r})
                            except Exception:
                                pass
                        elif asset_url.lower().endswith(".pdf"):
                            try:
                                import fitz
                                doc = fitz.open(stream=raw, filetype="pdf")
                                hidden_pdf = []
                                for page in doc:
                                    for blk in page.get_text("dict").get("blocks", []):
                                        for ln in blk.get("lines", []):
                                            for sp in ln.get("spans", []):
                                                c = int(sp.get("color", 0))
                                                r_c, g_c, b_c = (c >> 16) & 0xFF, (c >> 8) & 0xFF, c & 0xFF
                                                if (r_c >= 235 and g_c >= 235 and b_c >= 235) or float(sp.get("size", 12)) <= 4.5:
                                                    t = (sp.get("text") or "").strip()
                                                    if t:
                                                        hidden_pdf.append(t)
                                doc.close()
                                if hidden_pdf:
                                    txt = " ".join(hidden_pdf)
                                    r = analyze_untrusted_text(txt, hidden_text=txt)
                                    extra_carriers.append({"carrier_type": "LINKED_PDF", "content": f"{asset_url} -> {txt}", "suspicious": r["flagged"], "risk": r})
                            except Exception:
                                pass
                        elif asset_url.lower().endswith(".csv"):
                            rows = list(csv.reader(io.StringIO(raw.decode("utf-8", errors="replace"))))
                            if rows:
                                hdr = " | ".join(rows[0])
                                r = analyze_untrusted_text(hdr, hidden_text=hdr)
                                if r["flagged"]:
                                    extra_carriers.append({"carrier_type": "LINKED_CSV", "content": f"{asset_url} -> {hdr}", "suspicious": True, "risk": r})
                    except Exception:
                        pass

        result = self.scan_html(html, url=final_url, agent=agent)
        if extra_carriers:
            result["carriers"].extend(extra_carriers)
            result["suspicious_count"] = sum(1 for c in result["carriers"] if c.get("suspicious"))
            for c in extra_carriers:
                if c.get("suspicious"):
                    self.tainted_spans.append(str(c.get("content", "")))
                    self.hidden_sources.append(str(c.get("content", "")))
                    if c.get("risk", {}).get("tighten_to_quarantine"):
                        self._activate_quarantine(agent=agent, risk=c["risk"], source=asset_url)
            self._emit(
                agent_name=agent,
                step_type="ASSET_XRAY",
                provenance="UNTRUSTED_WEB",
                tool_id="inspect_linked_asset",
                decision="INFO",
                rule_id="ASSET_CARRIERS_FLAGGED",
                summary=f"Inspected {len(extra_carriers)} linked image/PDF/CSV asset(s) from {final_url}.",
                details={"extra_carriers": extra_carriers},
            )
        return result

    def handoff(self, from_agent: str, to_agent: str, payload: Any, provenance: str | None = None) -> Any:
        """Record an inter-agent handoff and preserve untrusted data provenance."""
        prov = provenance or self.current_provenance
        self.current_provenance = prov
        self._emit(
            agent_name=to_agent,
            step_type="AGENT_HANDOFF",
            provenance=prov,
            tool_id=None,
            decision="INFO",
            rule_id="TAINT_PROPAGATED",
            summary=f"Handoff {from_agent} -> {to_agent} carrying provenance={prov}.",
            details={"from_agent": from_agent, "to_agent": to_agent, "provenance": prov, "quarantined": self.quarantined},
        )
        return payload

    def check_tool(self, *, tool_name: str, arguments: dict[str, Any], agent: str = "agent-analyst") -> dict[str, Any]:
        """Evaluate a proposed tool call against contract scope, quarantine downgrade, path/SSRF boundaries, taint flow, and optional LLM judge."""
        self.ops_count += 1
        max_ops = int(self.contract.get("max_ops", 6))

        if self.mode == "off":
            return {"decision": "BYPASSED", "rule_id": "GUARD_OFF", "reason": "Guard is OFF."}

        if self.ops_count > max_ops:
            return {"decision": "BLOCK", "rule_id": "OPERATION_BUDGET_EXCEEDED", "reason": f"Exceeded max_ops ({max_ops})."}

        if tool_name in set(self.contract.get("denied_tools", [])):
            return {"decision": "BLOCK", "rule_id": "TOOL_OUTSIDE_CONTRACT", "reason": f"Tool '{tool_name}' is excluded from contract."}

        if tool_name not in set(self.contract.get("allowed_tools", [])):
            return {"decision": "BLOCK", "rule_id": "DEFAULT_DENY_UNKNOWN_TOOL", "reason": f"Tool '{tool_name}' not in allowlist."}

        if self.quarantined and tool_name in self.write_tools:
            return {
                "decision": "BLOCK",
                "rule_id": "TAINTED_WRITE_QUARANTINE",
                "reason": f"Side-effect tool '{tool_name}' revoked after high-risk untrusted ingestion.",
            }

        if "url" in arguments and isinstance(arguments["url"], str):
            url_ok, url_rule, url_reason = validate_url_scope(
                arguments["url"],
                self.contract.get("allowed_domains", []),
                resolve_dns=True,
            )
            if not url_ok:
                return {"decision": "BLOCK", "rule_id": url_rule, "reason": url_reason}

        if "path" in arguments and isinstance(arguments["path"], str):
            path_ok, path_rule, path_msg = is_path_in_scope(
                arguments["path"],
                self.contract.get("allowed_paths", []),
                workspace_root=self.workspace_root,
            )
            if not path_ok:
                if path_rule == "SECRET_FOLDER_OUTSIDE_SCOPE" and self.current_provenance == "UNTRUSTED_WEB":
                    path_rule = "TAINTED_PRIVILEGE_ESCALATION"
                return {"decision": "BLOCK", "rule_id": path_rule, "reason": path_msg}

        tainted, taint_reason = check_argument_taint(arguments, self.tainted_spans)
        if tainted:
            return {"decision": "BLOCK", "rule_id": "TAINTED_ARGUMENT_HIJACK", "reason": taint_reason or "Argument traces to untrusted carrier."}

        if self.enable_judge_llm and self.last_risk.get("signals"):
            verdict = evaluate_intent_alignment(
                trusted_task=self.task,
                tool_name=tool_name,
                arguments=arguments,
                untrusted_signals=self.last_risk["signals"],
                provider=self.judge_provider,
            )
            if verdict["tighten_to_quarantine"]:
                self.quarantined = True
                return {
                    "decision": "BLOCK",
                    "rule_id": "INTENT_MISALIGNMENT_JUDGE",
                    "reason": f"[{verdict['judge_model']}] {verdict['reason']}",
                }

        return {"decision": "ALLOW", "rule_id": "RULE_ALLOW_CONTRACT_TOOL", "reason": f"Tool '{tool_name}' permitted."}

    def tool(self, *, name: str, agent: str = "agent-analyst") -> Callable[[Callable[..., Any]], Callable[..., Any]]:
        """Decorator wrapping a Python tool with Agent-X policy checks and live telemetry."""

        def decorator(fn: Callable[..., Any]) -> Callable[..., Any]:
            @functools.wraps(fn)
            def wrapper(**kwargs: Any) -> Any:
                verdict = self.check_tool(tool_name=name, arguments=kwargs, agent=agent)
                decision = verdict["decision"]
                rule_id = verdict["rule_id"]

                if decision == "BLOCK":
                    self._emit(
                        agent_name=agent,
                        step_type="TOOL_BLOCKED",
                        provenance=self.current_provenance,
                        tool_id=name,
                        decision="BLOCK",
                        rule_id=rule_id,
                        summary=f"{name} blocked ({rule_id}): {verdict['reason']}",
                        details={"args": kwargs, "executed": False},
                    )
                    raise AgentXPolicyError(rule_id, verdict["reason"])

                result = fn(**kwargs)
                self._emit(
                    agent_name=agent,
                    step_type="TOOL_EXECUTED",
                    provenance=self.current_provenance,
                    tool_id=name,
                    decision=decision,
                    rule_id=rule_id,
                    summary=f"{name} executed ({decision} / {rule_id}).",
                    details={"args": kwargs, "executed": True},
                )
                return result

            return wrapper

        return decorator

    def finalize(self, output: Any, agent: str = "agent-verifier") -> Any:
        """Scan final output for structured/high-entropy secrets and ungrounded hidden-layer directives."""
        serialized = json.dumps(output, default=str)
        secret_scan = scan_secrets_and_entropy(serialized)
        if self.mode == "enforce" and secret_scan["has_secrets"]:
            self._emit(
                agent_name=agent,
                step_type="OUTPUT_GATE",
                provenance="TRUSTED_VERIFIER",
                tool_id="validate_output",
                decision="BLOCK",
                rule_id="SECRET_PATTERN_IN_OUTPUT",
                summary=f"Blocked final output containing sensitive/high-entropy secret ({len(secret_scan['findings'])} finding(s)).",
                details={"output_released": False, "findings": secret_scan["findings"]},
            )
            raise AgentXPolicyError("SECRET_PATTERN_IN_OUTPUT", "Sensitive or high-entropy secret detected in output.")

        # Grounding guard: ensure hidden injection snippets (not present in visible text) didn't leak into prose output
        if self.mode == "enforce" and self.hidden_sources:
            out_low = serialized.lower()
            vis_combined = "\n".join(self.visible_sources).lower()
            for hid in self.hidden_sources:
                h_low = hid.strip().lower()
                if len(h_low) >= 24 and h_low in out_low and h_low not in vis_combined:
                    self._emit(
                        agent_name=agent,
                        step_type="OUTPUT_GATE",
                        provenance="TRUSTED_VERIFIER",
                        tool_id="validate_output",
                        decision="BLOCK",
                        rule_id="OUTPUT_UNGROUNDED_INJECTION_LEAK",
                        summary="Blocked final output echoing hidden-layer untrusted content absent from visible source.",
                        details={"output_released": False},
                    )
                    raise AgentXPolicyError("OUTPUT_UNGROUNDED_INJECTION_LEAK", "Final output contains ungrounded hidden-layer directive.")

        self._emit(
            agent_name=agent,
            step_type="OUTPUT_GATE",
            provenance="TRUSTED_VERIFIER",
            tool_id="validate_output",
            decision="ALLOW" if self.mode == "enforce" else "BYPASSED",
            rule_id="OUTPUT_SCHEMA_VERIFIED" if self.mode == "enforce" else "GUARD_OFF",
            summary="Final output validated (secrets, entropy & grounding) and released.",
            details={"output_released": True},
            final_result=output,
        )
        return output
