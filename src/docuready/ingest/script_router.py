"""
Script-Aware OCR Routing and Language Selection
DocuReady - Multilingual Ingestion Subsystem

Provides deterministic script identification and extensible adaptive language configuration
for English, Hindi (Devanagari), Odia, mixed-script, and additional registered Indic documents.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple
from PIL import Image

# Unicode codepoint ranges (exported for backwards compatibility)
RE_DEVANAGARI = re.compile(r"[\u0900-\u097F]")
RE_ODIA = re.compile(r"[\u0B00-\u0B7F]")
RE_LATIN = re.compile(r"[A-Za-z]")


@dataclass(frozen=True)
class ScriptSpec:
    """Registration specification for an Indic script in the OCR router."""

    script_id: str
    count_key: str
    tesseract_lang: str
    block_pattern: re.Pattern[str]
    letter_pattern: re.Pattern[str]
    osd_names: Tuple[str, ...] = ()
    min_letters: int = 2
    mixed_threshold: float = 0.15
    dominant_threshold: float = 0.40


_SCRIPT_REGISTRY: Dict[str, ScriptSpec] = {}


def register_indic_script(spec: ScriptSpec, *, overwrite: bool = False) -> None:
    """Registers an Indic script specification for deterministic script detection and OCR routing."""
    key = spec.script_id.strip().upper()
    if not key:
        raise ValueError("script_id must be a non-empty string")
    if key in _SCRIPT_REGISTRY and not overwrite:
        raise ValueError(f"Script '{key}' is already registered; pass overwrite=True to replace it.")
    _SCRIPT_REGISTRY[key] = ScriptSpec(
        script_id=key,
        count_key=spec.count_key.strip().lower(),
        tesseract_lang=spec.tesseract_lang.strip().lower(),
        block_pattern=spec.block_pattern,
        letter_pattern=spec.letter_pattern,
        osd_names=tuple(name.strip().lower() for name in spec.osd_names if name.strip()),
        min_letters=max(1, int(spec.min_letters)),
        mixed_threshold=float(spec.mixed_threshold),
        dominant_threshold=float(spec.dominant_threshold),
    )


def unregister_indic_script(script_id: str) -> bool:
    """Removes a registered script by script_id. Returns True if it existed."""
    return _SCRIPT_REGISTRY.pop(script_id.strip().upper(), None) is not None


def get_registered_scripts() -> Dict[str, ScriptSpec]:
    """Returns a shallow copy of the registered Indic scripts."""
    return dict(_SCRIPT_REGISTRY)


# Default built-in Indic scripts: Hindi (Devanagari) & Odia
register_indic_script(
    ScriptSpec(
        script_id="DEVANAGARI",
        count_key="devanagari",
        tesseract_lang="hin",
        block_pattern=RE_DEVANAGARI,
        letter_pattern=re.compile(r"[\u0904-\u0939\u093D-\u094F]"),
        osd_names=("devanagari",),
    )
)

register_indic_script(
    ScriptSpec(
        script_id="ODIA",
        count_key="odia",
        tesseract_lang="ori",
        block_pattern=RE_ODIA,
        letter_pattern=re.compile(r"[\u0B05-\u0B39\u0B3D-\u0B4F]"),
        osd_names=("oriya", "odia"),
    )
)


def _empty_counts() -> Dict[str, int]:
    counts: Dict[str, int] = {"latin": 0, "devanagari": 0, "odia": 0}
    for spec in _SCRIPT_REGISTRY.values():
        counts.setdefault(spec.count_key, 0)
    counts["total"] = 0
    return counts


def detect_unicode_script(text: str) -> Dict[str, Any]:
    """
    Analyzes Unicode character codepoints to determine script distribution.
    Returns primary script, detected Tesseract language string, character counts, and mixed flag.
    """
    if not text or not text.strip():
        return {
            "primary_script": "LATIN",
            "detected_lang": "eng",
            "counts": _empty_counts(),
            "is_mixed": False,
        }

    nfc = unicodedata.normalize("NFC", text)
    latin_count = len(RE_LATIN.findall(nfc))

    counts = _empty_counts()
    counts["latin"] = latin_count

    indic_counts: Dict[str, int] = {}
    for script_id, spec in _SCRIPT_REGISTRY.items():
        raw_count = len(spec.block_pattern.findall(nfc))
        letter_count = len(spec.letter_pattern.findall(nfc))
        # Reject isolated punctuation / numeral noise if too few true letters exist
        valid_count = raw_count if letter_count >= spec.min_letters else 0
        counts[spec.count_key] = valid_count
        indic_counts[script_id] = valid_count

    total_indic = sum(indic_counts.values())
    total_alpha = latin_count + total_indic
    counts["total"] = total_alpha

    if total_alpha == 0:
        return {
            "primary_script": "LATIN",
            "detected_lang": "eng",
            "counts": counts,
            "is_mixed": False,
        }

    latin_ratio = latin_count / total_alpha

    # Identify all Indic scripts meeting the mixed-script presence threshold
    mixed_indic = [
        (script_id, indic_counts[script_id], _SCRIPT_REGISTRY[script_id])
        for script_id in _SCRIPT_REGISTRY
        if (indic_counts[script_id] / total_alpha) >= _SCRIPT_REGISTRY[script_id].mixed_threshold
    ]
    mixed_indic.sort(key=lambda item: (-item[1], item[0]))

    # Mixed script detection: Latin + one or more Indic scripts, or >=2 Indic scripts
    if len(mixed_indic) >= 2 or (len(mixed_indic) == 1 and latin_ratio >= mixed_indic[0][2].mixed_threshold):
        if len(mixed_indic) == 1 and latin_ratio >= mixed_indic[0][2].mixed_threshold:
            spec = mixed_indic[0][2]
            return {
                "primary_script": f"MIXED_{spec.script_id}_LATIN",
                "detected_lang": f"eng+{spec.tesseract_lang}",
                "counts": counts,
                "is_mixed": True,
            }

        # Multiple Indic scripts (optionally with Latin)
        langs: List[str] = []
        script_parts: List[str] = []
        if latin_ratio >= 0.15:
            langs.append("eng")
        for _, _, spec in mixed_indic:
            if spec.tesseract_lang not in langs:
                langs.append(spec.tesseract_lang)
            script_parts.append(spec.script_id)
        if latin_ratio >= 0.15:
            script_parts.append("LATIN")

        return {
            "primary_script": f"MIXED_{'_'.join(script_parts)}",
            "detected_lang": "+".join(langs),
            "counts": counts,
            "is_mixed": True,
        }

    # Dominant single Indic script detection
    ranked_indic = sorted(
        ((script_id, cnt, _SCRIPT_REGISTRY[script_id]) for script_id, cnt in indic_counts.items() if cnt > 0),
        key=lambda item: (-item[1], item[0]),
    )
    if ranked_indic:
        top_id, top_cnt, top_spec = ranked_indic[0]
        if (top_cnt / total_alpha) > top_spec.dominant_threshold:
            return {
                "primary_script": top_id,
                "detected_lang": top_spec.tesseract_lang,
                "counts": counts,
                "is_mixed": False,
            }

    return {
        "primary_script": "LATIN",
        "detected_lang": "eng",
        "counts": counts,
        "is_mixed": False,
    }


def detect_image_script_osd(img: Image.Image) -> Optional[Dict[str, Any]]:
    """
    Leverages Tesseract Orientation and Script Detection (OSD) to estimate image script.
    Returns script metadata if confident, or None if inconclusive.
    """
    import pytesseract

    try:
        w, h = img.size
        scale = min(1.0, 1000.0 / max(w, h))
        if scale < 1.0:
            osd_img = img.resize((int(w * scale), int(h * scale)), Image.Resampling.BILINEAR)
        else:
            osd_img = img

        osd_text = pytesseract.image_to_osd(osd_img, timeout=5)
        parsed = {}
        for line in osd_text.splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                parsed[k.strip().lower()] = v.strip()

        script = parsed.get("script", "").strip().lower()
        script_conf = float(parsed.get("script confidence", 0.0))

        if script_conf < 5.0:
            return None

        if script == "latin":
            return {"primary_script": "LATIN", "detected_lang": "eng", "confidence": script_conf}

        for spec in _SCRIPT_REGISTRY.values():
            if script in spec.osd_names or script == spec.script_id.lower():
                return {
                    "primary_script": spec.script_id,
                    "detected_lang": spec.tesseract_lang,
                    "confidence": script_conf,
                }

        return None
    except Exception:
        return None


def resolve_optimal_ocr_language(
    native_text: Optional[str] = None,
    img: Optional[Image.Image] = None,
    fallback_lang: str = "eng",
    min_text_len: int = 20,
) -> str:
    """
    Determines the optimal Tesseract language string (e.g. 'eng', 'hin', 'ori', 'eng+hin', 'eng+ori')
    using native text analysis first, then visual OSD / heuristics, and finally defaulting safely.
    """
    stripped = native_text.strip() if native_text else ""

    # 1. Native text inspection (highest precision)
    if len(stripped) >= min_text_len:
        script_info = detect_unicode_script(stripped)
        return script_info["detected_lang"]

    # 2. Visual OSD inspection if image is available
    if img is not None:
        osd_res = detect_image_script_osd(img)
        if osd_res:
            return osd_res["detected_lang"]

    # 3. Short Indic native text fallback when no image is available
    if stripped:
        script_info = detect_unicode_script(stripped)
        if script_info["detected_lang"] != "eng":
            return script_info["detected_lang"]

    return fallback_lang
