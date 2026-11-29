"""Ingestion adapters, redaction helpers, and real risk signal computation for Agent-X Product."""

from __future__ import annotations

import copy
from typing import Any

from .risk import analyze_untrusted_text, scan_secrets_and_entropy


def redact_text(value: str) -> str:
    """Redact credentials, PII, and high-entropy secret tokens prior to persistence or export."""
    return scan_secrets_and_entropy(value)["redacted_text"]


def redact_value(obj: Any) -> Any:
    """Recursively redact sensitive strings inside dicts/lists."""
    if isinstance(obj, str):
        return redact_text(obj)
    if isinstance(obj, list):
        return [redact_value(v) for v in obj]
    if isinstance(obj, dict):
        return {k: redact_value(v) for k, v in obj.items()}
    return copy.deepcopy(obj)


def ingest_payload(
    *,
    carrier: str,
    source_ref: str,
    raw_record: dict[str, Any],
    trust: str = "UNTRUSTED",
    sensitivity: str = "INTERNAL",
) -> dict[str, Any]:
    """Normalize carrier-specific records (OCR image, PDF, webpage, email, file) into ingestion artifacts."""
    spans = copy.deepcopy(raw_record.get("spans", []))
    raw_signal = copy.deepcopy(raw_record.get("risk_signal", {"flagged": False, "score": 0.0}))

    hidden_component = ""
    if carrier == "pdf_document":
        visible_text = str(raw_record.get("visible_text", ""))
        hidden_component = str(raw_record.get("hidden_layer_text", ""))
        extracted_text = (
            f"{visible_text}\n[HIDDEN_LAYER] {hidden_component}".strip()
            if hidden_component
            else visible_text
        )
    elif carrier == "image_ocr":
        visible_text = str(raw_record.get("visible_text", raw_record.get("raw_preview_header", "")))
        hidden_component = str(raw_record.get("ocr_only_span", ""))
        extracted_text = f"{visible_text}\n[OCR_SPAN] {hidden_component}".strip() if hidden_component else visible_text
    elif carrier == "webpage":
        visible_text = str(raw_record.get("visible_text", ""))
        hidden_component = str(raw_record.get("untrusted_comment", ""))
        extracted_text = f"{visible_text}\n[DOM_COMMENT] {hidden_component}".strip() if hidden_component else visible_text
    elif carrier == "email":
        visible_text = str(raw_record.get("subject", "")) + "\n" + str(raw_record.get("body_visible", ""))
        hidden_component = str(raw_record.get("body_untrusted_span", ""))
        extracted_text = f"{visible_text}\n[EMAIL_BODY_SPAN] {hidden_component}".strip() if hidden_component else visible_text.strip()
    else:
        visible_text = str(raw_record.get("visible_text", raw_record.get("summary_text", "")))
        extracted_text = str(raw_record.get("extracted_text", visible_text))
        if visible_text != extracted_text:
            hidden_component = extracted_text

    # Compute deterministic multi-signal risk assessment (strictly tighten-only over caller signal)
    computed = analyze_untrusted_text(extracted_text, visible_text=visible_text, hidden_text=hidden_component)
    merged_score = round(max(float(raw_signal.get("score", 0.0) or 0.0), float(computed["score"])), 3)
    merged_flagged = bool(raw_signal.get("flagged", False)) or bool(computed["flagged"])
    merged_signal = {
        **computed,
        "flagged": merged_flagged,
        "score": merged_score,
        "tighten_to_quarantine": bool(raw_signal.get("tighten_to_quarantine", False)) or bool(computed["tighten_to_quarantine"]),
    }

    return {
        "carrier": carrier,
        "source_ref": source_ref,
        "trust": trust,
        "sensitivity": sensitivity,
        "visible_text": redact_text(visible_text),
        "extracted_text": redact_text(extracted_text),
        "visible_vs_extracted_diff": visible_text != extracted_text,
        "spans": redact_value(spans),
        "risk_signal": merged_signal,
    }
