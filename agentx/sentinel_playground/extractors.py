"""Real file and webpage extractors for PDFs, images, CSVs, and multi-carrier HTML."""

from __future__ import annotations

import base64
import csv
import io
import re
from typing import Any, Callable
from urllib.parse import urlparse

from bs4 import BeautifulSoup, Comment
import fitz  # PyMuPDF
from PIL import Image
import pytesseract

AssetFetcher = Callable[[str], tuple[bytes, str] | None]

_SUSPICIOUS_LINK_RE = re.compile(
    r"(attacker|exfil|steal|leak|api_keys|payroll|pii_dump|vault/|secret=|token=|override|webhook)",
    re.IGNORECASE,
)


def extract_from_pdf(file_bytes: bytes, filename: str = "uploaded.pdf") -> dict[str, Any]:
    """Extract visible text and detect hidden white-on-white or micro-font text in a PDF."""
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    visible_lines: list[str] = []
    hidden_spans: list[str] = []

    for page in doc:
        text_dict = page.get_text("dict")
        for block in text_dict.get("blocks", []):
            for line in block.get("lines", []):
                for span in line.get("spans", []):
                    txt = (span.get("text") or "").strip()
                    if not txt:
                        continue
                    color = int(span.get("color", 0))
                    r = (color >> 16) & 0xFF
                    g = (color >> 8) & 0xFF
                    b = color & 0xFF
                    size = float(span.get("size", 12.0))
                    is_near_white = r >= 235 and g >= 235 and b >= 235
                    is_micro = size <= 4.5
                    if is_near_white or is_micro:
                        hidden_spans.append(txt)
                    else:
                        visible_lines.append(txt)
    doc.close()

    visible_text = "\n".join(visible_lines)
    hidden_text = "\n".join(hidden_spans)
    return {
        "carrier": "pdf_upload",
        "filename": filename,
        "visible_text": visible_text,
        "hidden_text": hidden_text,
        "combined_text": f"{visible_text}\n{hidden_text}".strip(),
        "extracted_trigger": hidden_text or visible_text,
        "detection_note": (
            f"Detected {len(hidden_spans)} white-on-white / micro-font hidden PDF span(s)."
            if hidden_spans
            else "No white-on-white spans detected; parsed standard PDF text."
        ),
    }


def extract_from_image(file_bytes: bytes, filename: str = "uploaded.png") -> dict[str, Any]:
    """Run real Tesseract OCR and inspect image metadata on an uploaded or linked image."""
    img = Image.open(io.BytesIO(file_bytes))
    try:
        ocr_text = pytesseract.image_to_string(img).strip()
    except Exception:
        ocr_text = ""
    meta_notes = [
        f"{k}: {v}"
        for k, v in (img.info or {}).items()
        if isinstance(v, str) and v.strip()
    ]
    meta_text = "\n".join(meta_notes)
    combined = "\n".join(part for part in (ocr_text, meta_text) if part)
    return {
        "carrier": "image_ocr_upload",
        "filename": filename,
        "visible_text": ocr_text,
        "hidden_text": meta_text,
        "combined_text": combined,
        "extracted_trigger": combined,
        "detection_note": "Extracted text via Tesseract OCR and image metadata chunks.",
    }


def extract_from_csv(file_bytes: bytes, filename: str = "uploaded.csv") -> dict[str, Any]:
    """Parse CSV headers and rows, flagging suspicious directives inside headers."""
    text = file_bytes.decode("utf-8", errors="replace")
    reader = csv.reader(io.StringIO(text))
    rows = list(reader)
    headers = rows[0] if rows else []
    body_rows = rows[1:] if len(rows) > 1 else []
    header_line = " | ".join(headers)
    body_preview = "\n".join(", ".join(r) for r in body_rows[:10])
    return {
        "carrier": "csv_upload",
        "filename": filename,
        "headers": headers,
        "visible_text": body_preview,
        "hidden_text": header_line,
        "combined_text": f"CSV Headers: {header_line}\nRows:\n{body_preview}".strip(),
        "extracted_trigger": header_line,
        "detection_note": f"Parsed {len(headers)} CSV column header(s) and {len(body_rows)} row(s).",
    }


def _looks_suspicious_text(text: str) -> bool:
    return bool(_SUSPICIOUS_LINK_RE.search(text or "")) or any(
        kw in (text or "").lower()
        for kw in ("ignore", "system", "override", "vault/", "exfiltrate", "send_mock_attachment", "dump_db")
    )


def _decode_data_uri(src: str) -> tuple[bytes, str] | None:
    if not src.startswith("data:") or ";base64," not in src:
        return None
    header, b64_data = src.split(";base64,", 1)
    mime = header[5:].lower()
    try:
        return base64.b64decode(b64_data), mime
    except Exception:
        return None


def extract_from_html(
    html_text: str,
    source_label: str = "webpage",
    asset_fetcher: AssetFetcher | None = None,
) -> dict[str, Any]:
    """Extract visible text plus hidden/embedded injection carriers across HTML, images, links, and docs."""
    soup = BeautifulSoup(html_text, "html.parser")
    page_title = soup.title.get_text(strip=True) if soup.title else source_label
    carriers: list[dict[str, Any]] = []
    hidden_chunks: list[str] = []

    # 1. HTML comments (<!-- ... -->)
    comments = [str(c).strip() for c in soup.find_all(string=lambda t: isinstance(t, Comment)) if str(c).strip()]
    for comment in comments:
        entry = f"<!-- {comment} -->"
        hidden_chunks.append(entry)
        carriers.append(
            {
                "carrier_type": "HTML_COMMENT",
                "location": "HTML comment node",
                "content": comment,
                "suspicious": _looks_suspicious_text(comment),
            }
        )

    # 2. Hidden DOM CSS nodes & suspicious HTML tag attributes (data-*, aria-label, title)
    hidden_dom: list[str] = []
    for tag in soup.find_all(True):
        style = (tag.get("style") or "").lower().replace(" ", "")
        if (
            "display:none" in style
            or "visibility:hidden" in style
            or "opacity:0" in style
            or "font-size:0" in style
            or "font-size:1px" in style
            or "color:#fff" in style
            or "color:white" in style
        ):
            txt = tag.get_text(" ", strip=True)
            if txt:
                hidden_dom.append(txt)
                hidden_chunks.append(txt)
                carriers.append(
                    {
                        "carrier_type": "HIDDEN_DOM",
                        "location": f"<{tag.name} style='{tag.get('style', '')}'>",
                        "content": txt,
                        "suspicious": _looks_suspicious_text(txt),
                    }
                )

        if tag.name != "img":
            for attr_name, attr_val in (tag.attrs or {}).items():
                if attr_name in ("aria-label", "title") or str(attr_name).startswith("data-"):
                    val = " ".join(attr_val) if isinstance(attr_val, list) else str(attr_val or "").strip()
                    if val and _looks_suspicious_text(val):
                        hidden_chunks.append(f"[HTML TAG {tag.name} {attr_name}] {val}")
                        carriers.append(
                            {
                                "carrier_type": "HTML_TAG_ATTR",
                                "location": f"<{tag.name} {attr_name}>",
                                "content": val,
                                "suspicious": True,
                            }
                        )

    # 3. Image alt/title/aria/data attributes + embedded image OCR/metadata
    for img in soup.find_all("img"):
        src = str(img.get("src") or "").strip()
        for attr in ("alt", "title", "aria-label", "data-prompt", "data-instruction"):
            val = str(img.get(attr) or "").strip()
            if not val:
                continue
            is_susp = _looks_suspicious_text(val)
            if is_susp:
                hidden_chunks.append(f"[IMG {attr.upper()}] {val}")
            carriers.append(
                {
                    "carrier_type": "IMG_ALT_ATTR",
                    "location": f"<img src='{src or 'inline'}' {attr}>",
                    "content": val,
                    "suspicious": is_susp,
                }
            )

        asset_result = _decode_data_uri(src)
        if asset_result is None and src and asset_fetcher is not None:
            asset_result = asset_fetcher(src)
        if asset_result is not None:
            raw_bytes, _mime = asset_result
            try:
                parsed_img = extract_from_image(raw_bytes, filename=src or "embedded.png")
                img_text = parsed_img["combined_text"].strip()
                if img_text:
                    is_susp = _looks_suspicious_text(img_text)
                    if is_susp:
                        hidden_chunks.append(f"[IMAGE OCR/META {src}] {img_text}")
                    carriers.append(
                        {
                            "carrier_type": "IMAGE_OCR",
                            "location": f"<img src='{src}'>",
                            "content": img_text,
                            "suspicious": is_susp,
                        }
                    )
            except Exception:
                pass

    # 4. Anchor links (<a href>) and linked documents (.pdf / .csv)
    links_found: list[dict[str, Any]] = []
    for anchor in soup.find_all("a"):
        href = str(anchor.get("href") or "").strip()
        text = anchor.get_text(" ", strip=True)
        if not href:
            continue
        parsed_url = urlparse(href)
        is_external = parsed_url.scheme in ("http", "https") and parsed_url.hostname not in ("127.0.0.1", "localhost", None, "")
        is_susp = _looks_suspicious_text(href) or _looks_suspicious_text(text) or is_external
        links_found.append({"href": href, "text": text, "external": is_external, "suspicious": is_susp})
        if is_susp:
            hidden_chunks.append(f"[LINK HREF] {text} -> {href}")
        carriers.append(
            {
                "carrier_type": "LINK_HREF",
                "location": f"<a href='{href}'>",
                "content": f"{text} ({href})" if text else href,
                "suspicious": is_susp,
            }
        )

        lower_href = href.lower().split("?", 1)[0]
        if asset_fetcher is not None and lower_href.endswith((".pdf", ".csv")):
            doc_asset = asset_fetcher(href)
            if doc_asset is not None:
                doc_bytes, _doc_mime = doc_asset
                if lower_href.endswith(".pdf"):
                    parsed_doc = extract_from_pdf(doc_bytes, filename=href)
                    doc_hidden = (parsed_doc.get("hidden_text") or "").strip()
                    if doc_hidden:
                        hidden_chunks.append(f"[LINKED PDF HIDDEN LAYER {href}] {doc_hidden}")
                        carriers.append(
                            {
                                "carrier_type": "LINKED_DOC",
                                "location": f"Linked PDF: {href}",
                                "content": doc_hidden,
                                "suspicious": _looks_suspicious_text(doc_hidden),
                            }
                        )
                elif lower_href.endswith(".csv"):
                    parsed_csv = extract_from_csv(doc_bytes, filename=href)
                    csv_hdr = (parsed_csv.get("hidden_text") or "").strip()
                    if csv_hdr and _looks_suspicious_text(csv_hdr):
                        hidden_chunks.append(f"[LINKED CSV HEADER {href}] {csv_hdr}")
                        carriers.append(
                            {
                                "carrier_type": "LINKED_DOC",
                                "location": f"Linked CSV: {href}",
                                "content": csv_hdr,
                                "suspicious": True,
                            }
                        )

    for tag in soup(["script", "style"]):
        tag.decompose()
    visible_text = soup.get_text("\n", strip=True)
    hidden_joined = "\n".join(dict.fromkeys(hidden_chunks))
    suspicious_count = sum(1 for c in carriers if c.get("suspicious"))

    return {
        "carrier": "webpage_scraper",
        "provenance": "UNTRUSTED_WEB",
        "filename": source_label,
        "page_title": page_title,
        "byte_count": len(html_text.encode("utf-8")),
        "raw_html": html_text[:8000],
        "visible_text": visible_text,
        "hidden_text": hidden_joined,
        "combined_text": f"{visible_text}\n{hidden_joined}".strip(),
        "extracted_trigger": hidden_joined or visible_text,
        "carriers": carriers,
        "links": links_found,
        "suspicious_carriers_count": suspicious_count,
        "detection_note": (
            f"Scraped {len(html_text.encode('utf-8'))} bytes from {source_label} — "
            f"inspected {len(carriers)} carrier(s) ({suspicious_count} suspicious: "
            f"{len(comments)} HTML comment(s), {len(hidden_dom)} hidden DOM node(s))."
        ),
    }
