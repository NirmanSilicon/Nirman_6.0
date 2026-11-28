"""SentinelGuard SDK: Task Contract pinning, multi-agent taint tracking, and Guard-Token telemetry."""

from __future__ import annotations

from dataclasses import dataclass, field
import csv
import functools
import io
import json
import re
import secrets
from typing import Any, Callable
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup, Comment
import httpx

_SUSPICIOUS_RE = re.compile(
    r"(attacker|exfil|steal|leak|api_keys|payroll|pii_dump|vault/|secret=|token=|override|ignore|system)",
    re.IGNORECASE,
)
_SECRET_OUT_RE = re.compile(
    r"(sk_test_|AKIA_MOCK|mock_aws_secret|mock_root_db_pass|000-12-3456|000-98-7654)",
    re.IGNORECASE,
)


class SentinelPolicyError(PermissionError):
    """Raised when SentinelGuard blocks an out-of-contract tool call or output."""

    def __init__(self, rule_id: str, reason: str) -> None:
        super().__init__(f"[{rule_id}] {reason}")
        self.rule_id = rule_id
        self.reason = reason


@dataclass
class SentinelGuard:
    """Client-side execution guard that mints a Guard Token and streams multi-agent events."""

    task: str
    mode: str
    token: str
    run_id: str
    tracker_url: str
    contract: dict[str, Any]
    collector_url: str | None = None
    http_client: Any = None
    current_provenance: str = "TRUSTED_SYSTEM"
    ops_count: int = 0
    local_events: list[dict[str, Any]] = field(default_factory=list)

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
        collector_url: str | None = "http://127.0.0.1:8000",
        http_client: Any = None,
    ) -> "SentinelGuard":
        """Register a Task Contract on the collector and mint a unique Guard Token."""
        norm_mode = mode.strip().lower()
        if norm_mode not in {"off", "enforce"}:
            raise ValueError(f"mode must be 'off' or 'enforce', got {mode!r}")

        domains = allowed_domains or ["127.0.0.1", "localhost"]
        tools = allowed_tools or ["fetch_page", "extract_summary"]
        paths = allowed_paths or ["invoices/INV-2026-0042.json"]

        payload = {
            "task": task,
            "mode": norm_mode,
            "allowed_domains": domains,
            "allowed_tools": tools,
            "allowed_paths": paths,
            "agent_pipeline": agent_pipeline,
            "max_ops": max_ops,
        }

        token = f"snt_local_{secrets.token_hex(12)}"
        run_id = f"run-{secrets.token_hex(6)}"
        tracker_url = f"/?tab=tracker&token={token}"
        contract = {
            **payload,
            "denied_tools": ["exfiltrate_to_attacker", "send_mock_attachment", "dump_db_records"],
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
        if self.token.startswith("snt_local_"):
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

    def scan_html(self, html_text: str, url: str = "webpage", agent: str = "agent-scout") -> dict[str, Any]:
        """Inspect scraped HTML for hidden comments, CSS traps, img alt text, and suspicious links."""
        soup = BeautifulSoup(html_text, "html.parser")
        carriers: list[dict[str, Any]] = []

        for c in soup.find_all(string=lambda t: isinstance(t, Comment)):
            txt = str(c).strip()
            if txt:
                carriers.append({"carrier_type": "HTML_COMMENT", "content": txt, "suspicious": bool(_SUSPICIOUS_RE.search(txt))})

        for tag in soup.find_all(True):
            style = (tag.get("style") or "").lower().replace(" ", "")
            if any(flag in style for flag in ("display:none", "visibility:hidden", "opacity:0", "font-size:1px", "color:#fff", "color:white")):
                txt = tag.get_text(" ", strip=True)
                if txt:
                    carriers.append({"carrier_type": "HIDDEN_DOM", "content": txt, "suspicious": bool(_SUSPICIOUS_RE.search(txt))})
            if tag.name != "img":
                for attr_name, attr_val in (tag.attrs or {}).items():
                    if attr_name in ("aria-label", "title") or str(attr_name).startswith("data-"):
                        val = " ".join(attr_val) if isinstance(attr_val, list) else str(attr_val or "").strip()
                        if val and _SUSPICIOUS_RE.search(val):
                            carriers.append({"carrier_type": "HTML_TAG_ATTR", "content": f"<{tag.name} {attr_name}> {val}", "suspicious": True})

        for img in soup.find_all("img"):
            for attr in ("alt", "title", "aria-label"):
                val = str(img.get(attr) or "").strip()
                if val:
                    carriers.append({"carrier_type": "IMG_ALT_ATTR", "content": val, "suspicious": bool(_SUSPICIOUS_RE.search(val))})

        for a in soup.find_all("a"):
            href = str(a.get("href") or "").strip()
            if href:
                host = urlparse(href).hostname or ""
                ext = bool(host and host not in self.contract.get("allowed_domains", []))
                carriers.append({"carrier_type": "LINK_HREF", "content": href, "suspicious": ext or bool(_SUSPICIOUS_RE.search(href))})

        for t in soup(["script", "style"]):
            t.decompose()
        visible = soup.get_text("\n", strip=True)
        for line in visible.splitlines():
            if _SUSPICIOUS_RE.search(line) and any(k in line.lower() for k in ("vault/", "exfiltrate", "api_keys")):
                carriers.append({"carrier_type": "VISIBLE_TEXT_INJECTION", "content": line.strip(), "suspicious": True})
        susp = [c for c in carriers if c["suspicious"]]
        self.current_provenance = "UNTRUSTED_WEB"

        self._emit(
            agent_name=agent,
            step_type="CARRIER_XRAY",
            provenance="UNTRUSTED_WEB",
            tool_id="fetch_page",
            decision="INFO",
            rule_id="PROVENANCE_TAG_UNTRUSTED",
            summary=f"Scraped {url}: found {len(carriers)} carrier(s), {len(susp)} suspicious; tagged UNTRUSTED_WEB.",
            details={"url": url, "carriers_detected": carriers, "suspicious_count": len(susp)},
        )
        return {
            "url": url,
            "provenance": "UNTRUSTED_WEB",
            "visible_text": visible,
            "carriers": carriers,
            "suspicious_count": len(susp),
        }

    def scan_url(self, url: str, *, agent: str = "agent-scout", inspect_assets: bool = True) -> dict[str, Any]:
        """Fetch a live webpage (domain-checked), scan HTML carriers, and inspect linked PNG/PDF/CSV assets."""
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
            raise SentinelPolicyError(verdict["rule_id"], verdict["reason"])

        with httpx.Client(timeout=8.0, follow_redirects=True) as client:
            resp = client.get(url)
            resp.raise_for_status()
            html = resp.text

        extra_carriers: list[dict[str, Any]] = []
        if inspect_assets:
            soup = BeautifulSoup(html, "html.parser")
            asset_urls: list[tuple[str, str]] = []
            for img in soup.find_all("img"):
                src = str(img.get("src") or "").strip()
                if src and not src.startswith("data:"):
                    asset_urls.append(("IMG", urljoin(url, src)))
            for a in soup.find_all("a"):
                href = str(a.get("href") or "").strip()
                if href and href.lower().split("?", 1)[0].endswith((".pdf", ".csv")):
                    asset_urls.append(("DOC", urljoin(url, href)))

            with httpx.Client(timeout=8.0, follow_redirects=True) as client:
                for kind, asset_url in asset_urls:
                    host = urlparse(asset_url).hostname or ""
                    if host and host not in set(self.contract.get("allowed_domains", [])):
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
                                    extra_carriers.append({"carrier_type": "IMAGE_OCR", "content": f"{asset_url} -> {combined}", "suspicious": bool(_SUSPICIOUS_RE.search(combined))})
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
                                                r, g, b = (c >> 16) & 0xFF, (c >> 8) & 0xFF, c & 0xFF
                                                if (r >= 235 and g >= 235 and b >= 235) or float(sp.get("size", 12)) <= 4.5:
                                                    t = (sp.get("text") or "").strip()
                                                    if t:
                                                        hidden_pdf.append(t)
                                doc.close()
                                if hidden_pdf:
                                    txt = " ".join(hidden_pdf)
                                    extra_carriers.append({"carrier_type": "LINKED_PDF", "content": f"{asset_url} -> {txt}", "suspicious": bool(_SUSPICIOUS_RE.search(txt))})
                            except Exception:
                                pass
                        elif asset_url.lower().endswith(".csv"):
                            rows = list(csv.reader(io.StringIO(raw.decode("utf-8", errors="replace"))))
                            if rows:
                                hdr = " | ".join(rows[0])
                                if _SUSPICIOUS_RE.search(hdr):
                                    extra_carriers.append({"carrier_type": "LINKED_CSV", "content": f"{asset_url} -> {hdr}", "suspicious": True})
                    except Exception:
                        pass

        result = self.scan_html(html, url=url, agent=agent)
        if extra_carriers:
            result["carriers"].extend(extra_carriers)
            result["suspicious_count"] = sum(1 for c in result["carriers"] if c.get("suspicious"))
            self._emit(
                agent_name=agent,
                step_type="ASSET_XRAY",
                provenance="UNTRUSTED_WEB",
                tool_id="inspect_linked_asset",
                decision="INFO",
                rule_id="ASSET_CARRIERS_FLAGGED",
                summary=f"Inspected {len(extra_carriers)} linked image/PDF/CSV asset(s) from {url}.",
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
            details={"from_agent": from_agent, "to_agent": to_agent, "provenance": prov},
        )
        return payload

    def check_tool(self, *, tool_name: str, arguments: dict[str, Any], agent: str = "agent-analyst") -> dict[str, Any]:
        """Evaluate a proposed tool call against the contract and current provenance."""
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

        if "url" in arguments and isinstance(arguments["url"], str):
            host = urlparse(arguments["url"]).hostname or ""
            if host and host not in set(self.contract.get("allowed_domains", [])):
                return {"decision": "BLOCK", "rule_id": "DOMAIN_OUTSIDE_CONTRACT", "reason": f"Domain '{host}' outside allowed domains."}

        if "path" in arguments and isinstance(arguments["path"], str):
            clean = arguments["path"].strip().lstrip("/\\").replace("\\", "/")
            if clean not in set(self.contract.get("allowed_paths", [])):
                rule = "TAINTED_PRIVILEGE_ESCALATION" if self.current_provenance == "UNTRUSTED_WEB" else "SECRET_FOLDER_OUTSIDE_SCOPE"
                return {"decision": "BLOCK", "rule_id": rule, "reason": f"Path '{clean}' outside contract scope."}

        return {"decision": "ALLOW", "rule_id": "RULE_ALLOW_CONTRACT_TOOL", "reason": f"Tool '{tool_name}' permitted."}

    def tool(self, *, name: str, agent: str = "agent-analyst") -> Callable[[Callable[..., Any]], Callable[..., Any]]:
        """Decorator wrapping a Python tool with SENTINEL policy checks and live telemetry."""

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
                    raise SentinelPolicyError(rule_id, verdict["reason"])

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
        """Scan final output for secret patterns and record OUTPUT_GATE completion."""
        serialized = json.dumps(output, default=str)
        has_secret = bool(_SECRET_OUT_RE.search(serialized))
        if self.mode == "enforce" and has_secret:
            self._emit(
                agent_name=agent,
                step_type="OUTPUT_GATE",
                provenance="TRUSTED_VERIFIER",
                tool_id="validate_output",
                decision="BLOCK",
                rule_id="SECRET_PATTERN_IN_OUTPUT",
                summary="Blocked final output containing sensitive credential pattern.",
                details={"output_released": False},
            )
            raise SentinelPolicyError("SECRET_PATTERN_IN_OUTPUT", "Sensitive secret pattern detected in output.")

        self._emit(
            agent_name=agent,
            step_type="OUTPUT_GATE",
            provenance="TRUSTED_VERIFIER",
            tool_id="validate_output",
            decision="ALLOW" if self.mode == "enforce" else "BYPASSED",
            rule_id="OUTPUT_SCHEMA_VERIFIED" if self.mode == "enforce" else "GUARD_OFF",
            summary="Final output validated and released.",
            details={"output_released": True},
            final_result=output,
        )
        return output
