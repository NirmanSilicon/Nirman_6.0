"""Indic OCR Evaluation & Language Quality Harness.

Provides deterministic, Unicode-NFC-normalized evaluation primitives for English,
Hindi (Devanagari), Odia, and mixed-script document OCR pipelines:

- Character Error Rate (CER) and Word Error Rate (WER) via Levenshtein distance
- Structured ``IndicEvalSample`` representation with dataset provenance & license
- ``evaluate_indic_samples`` reporting mean CER, mean WER, field extraction
  accuracy, normalization accuracy, and failure categories while strictly
  separating ``synthetic`` vs ``real_world`` buckets and explicitly marking
  synthetic results as non-production-representative.
"""

from __future__ import annotations

import unicodedata
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Sequence, Set, Tuple

SYNTHETIC_REPRESENTATIVENESS_LABEL = "NON_PRODUCTION_REPRESENTATIVE_SYNTHETIC"
REAL_WORLD_REPRESENTATIVENESS_LABEL = "PRODUCTION_REPRESENTATIVE_REAL_WORLD"
SYNTHETIC_NON_PRODUCTION_WARNING = (
    "Synthetic evaluation results are NON-PRODUCTION-REPRESENTATIVE and must not "
    "be used to claim real-world OCR accuracy."
)


def _normalize_nfc(text: Optional[str]) -> str:
    """Return Unicode NFC-normalized text, treating None as empty string."""
    if text is None:
        return ""
    return unicodedata.normalize("NFC", str(text))


def _collapse_whitespace(text: str) -> str:
    """Collapse any Unicode whitespace runs to single ASCII spaces and strip."""
    return " ".join(text.split())


def _levenshtein_distance(seq1: Sequence[Any], seq2: Sequence[Any]) -> int:
    """Compute exact Levenshtein edit distance between two sequences."""
    len1, len2 = len(seq1), len(seq2)
    if len1 < len2:
        return _levenshtein_distance(seq2, seq1)
    if len2 == 0:
        return len1

    prev_row = list(range(len2 + 1))
    for i, item1 in enumerate(seq1, start=1):
        curr_row = [i]
        for j, item2 in enumerate(seq2, start=1):
            cost = 0 if item1 == item2 else 1
            curr_row.append(
                min(
                    prev_row[j] + 1,      # deletion
                    curr_row[j - 1] + 1,  # insertion
                    prev_row[j - 1] + cost,  # substitution
                )
            )
        prev_row = curr_row
    return prev_row[-1]


def compute_cer(reference: str, hypothesis: str) -> float:
    """Compute Unicode-NFC-normalized Character Error Rate (CER).

    CER = Levenshtein(ref_chars, hyp_chars) / len(ref_chars), with whitespace
    runs collapsed to single spaces after NFC normalization.

    Edge cases:
    - Both empty after normalization -> 0.0
    - Empty reference with non-empty hypothesis -> 1.0
    - Unclamped when reference is non-empty so length blowups (> 1.0) are visible.
    """
    ref = _collapse_whitespace(_normalize_nfc(reference))
    hyp = _collapse_whitespace(_normalize_nfc(hypothesis))

    if not ref and not hyp:
        return 0.0
    if not ref:
        return 1.0

    dist = _levenshtein_distance(ref, hyp)
    return dist / len(ref)


def compute_wer(reference: str, hypothesis: str) -> float:
    """Compute Unicode-NFC-normalized Word Error Rate (WER).

    Tokenizes both NFC-normalized strings on whitespace and computes word-level
    Levenshtein edit distance divided by the reference word count.

    Edge cases:
    - Both empty after tokenization -> 0.0
    - Empty reference with non-empty hypothesis -> 1.0
    """
    ref_words = _normalize_nfc(reference).split()
    hyp_words = _normalize_nfc(hypothesis).split()

    if not ref_words and not hyp_words:
        return 0.0
    if not ref_words:
        return 1.0

    dist = _levenshtein_distance(ref_words, hyp_words)
    return dist / len(ref_words)


@dataclass
class IndicEvalSample:
    """Single OCR evaluation sample with script, provenance, and field targets."""

    sample_id: str
    language: str
    script: str
    dataset_source: str
    dataset_license: str
    is_synthetic: bool
    reference_text: str
    hypothesis_text: str
    expected_fields: Dict[str, Any] = field(default_factory=dict)
    extracted_fields: Dict[str, Any] = field(default_factory=dict)
    expected_normalized: Dict[str, Any] = field(default_factory=dict)
    actual_normalized: Dict[str, Any] = field(default_factory=dict)

    def __post_init__(self) -> None:
        if not isinstance(self.is_synthetic, bool):
            raise ValueError(
                f"IndicEvalSample.is_synthetic must be a bool, got {type(self.is_synthetic).__name__}"
            )


def _normalize_value_for_compare(value: Any) -> Any:
    """Canonicalize values for deterministic field and normalization matching."""
    if value is None:
        return None
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        return _collapse_whitespace(_normalize_nfc(value))
    if isinstance(value, dict):
        return {str(k): _normalize_value_for_compare(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_normalize_value_for_compare(v) for v in value]
    return _collapse_whitespace(_normalize_nfc(str(value)))


def _is_missing_field_value(value: Any) -> bool:
    if value is None:
        return True
    if isinstance(value, str) and not value.strip():
        return True
    return False


def _score_dict_accuracy(
    expected: Dict[str, Any],
    actual: Dict[str, Any],
) -> Tuple[int, int, List[str], List[str]]:
    """Compare expected key-value pairs against actual dict.

    Returns (matched_count, total_expected, missing_keys, mismatched_keys).
    """
    matched = 0
    missing: List[str] = []
    mismatched: List[str] = []

    for key, exp_val in expected.items():
        if key not in actual:
            missing.append(key)
            continue

        act_val = actual[key]
        norm_exp = _normalize_value_for_compare(exp_val)
        norm_act = _normalize_value_for_compare(act_val)

        if norm_exp == norm_act:
            matched += 1
        elif _is_missing_field_value(act_val):
            missing.append(key)
        else:
            mismatched.append(key)

    return matched, len(expected), missing, mismatched


def _extract_script_families(text: str) -> Set[str]:
    """Identify coarse Unicode script families present in NFC-normalized text."""
    families: Set[str] = set()
    for ch in _normalize_nfc(text):
        cp = ord(ch)
        if ("A" <= ch <= "Z") or ("a" <= ch <= "z") or (0x00C0 <= cp <= 0x024F):
            families.add("LATIN")
        elif 0x0900 <= cp <= 0x097F:
            families.add("DEVANAGARI")
        elif 0x0B00 <= cp <= 0x0B7F:
            families.add("ODIA")
        elif 0x0980 <= cp <= 0x0D7F and unicodedata.category(ch).startswith("L"):
            families.add("INDIC_OTHER")
    return families


def _extract_digits(text: str) -> str:
    """Extract ASCII, Devanagari, and Odia digit characters in sequence."""
    digits: List[str] = []
    for ch in _normalize_nfc(text):
        cp = ord(ch)
        if ("0" <= ch <= "9") or (0x0966 <= cp <= 0x096F) or (0x0B66 <= cp <= 0x0B6F):
            digits.append(ch)
    return "".join(digits)


def _has_indic_digits(text: str) -> bool:
    for ch in _normalize_nfc(text):
        cp = ord(ch)
        if (0x0966 <= cp <= 0x096F) or (0x0B66 <= cp <= 0x0B6F):
            return True
    return False


def _categorize_sample_failures(
    sample: IndicEvalSample,
    *,
    cer: float,
    wer: float,
    missing_fields: List[str],
    mismatched_fields: List[str],
    missing_norm: List[str],
    mismatched_norm: List[str],
) -> List[str]:
    """Assign deterministic failure categories for a single evaluated sample."""
    categories: List[str] = []
    ref_clean = _collapse_whitespace(_normalize_nfc(sample.reference_text))
    hyp_clean = _collapse_whitespace(_normalize_nfc(sample.hypothesis_text))

    if ref_clean and not hyp_clean:
        categories.append("empty_hypothesis")
    else:
        if cer > 1.0 or wer > 1.0:
            categories.append("catastrophic_length_mismatch")
        elif cer >= 0.2:
            categories.append("high_cer")
        elif cer > 0.0:
            categories.append("minor_ocr_error")

        if ref_clean and hyp_clean:
            ref_scripts = _extract_script_families(ref_clean)
            hyp_scripts = _extract_script_families(hyp_clean)
            if ref_scripts and hyp_scripts and ref_scripts != hyp_scripts:
                categories.append("script_confusion")

        ref_digits = _extract_digits(ref_clean)
        hyp_digits = _extract_digits(hyp_clean)
        if (_has_indic_digits(ref_clean) or ref_digits) and ref_digits != hyp_digits:
            categories.append("indic_numeral_error")

    if missing_fields:
        categories.append("missing_field")
    if mismatched_fields:
        categories.append("field_extraction_mismatch")
    if missing_norm or mismatched_norm:
        categories.append("normalization_failure")

    return categories


def _summarize_group(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Compute aggregate CER, WER, field/normalization accuracy, and failures."""
    if not records:
        return {
            "sample_count": 0,
            "mean_cer": None,
            "mean_wer": None,
            "field_extraction_accuracy": None,
            "normalization_accuracy": None,
            "field_counts": {"matched": 0, "total": 0},
            "normalization_counts": {"matched": 0, "total": 0},
            "failure_categories": {},
        }

    n = len(records)
    mean_cer = sum(r["cer"] for r in records) / n
    mean_wer = sum(r["wer"] for r in records) / n

    field_matched = sum(r["field_matched"] for r in records)
    field_total = sum(r["field_total"] for r in records)
    norm_matched = sum(r["norm_matched"] for r in records)
    norm_total = sum(r["norm_total"] for r in records)

    failure_counter: Counter[str] = Counter()
    for r in records:
        failure_counter.update(r["failure_categories"])

    return {
        "sample_count": n,
        "mean_cer": mean_cer,
        "mean_wer": mean_wer,
        "field_extraction_accuracy": (field_matched / field_total) if field_total > 0 else None,
        "normalization_accuracy": (norm_matched / norm_total) if norm_total > 0 else None,
        "field_counts": {"matched": field_matched, "total": field_total},
        "normalization_counts": {"matched": norm_matched, "total": norm_total},
        "failure_categories": dict(sorted(failure_counter.items())),
    }


def _evaluate_bucket(samples: List[IndicEvalSample], *, is_synthetic: bool) -> Dict[str, Any]:
    """Evaluate a homogeneous bucket (either all synthetic or all real_world)."""
    bucket_name = "synthetic" if is_synthetic else "real_world"
    representativeness_label = (
        SYNTHETIC_REPRESENTATIVENESS_LABEL if is_synthetic else REAL_WORLD_REPRESENTATIVENESS_LABEL
    )

    per_sample_records: List[Dict[str, Any]] = []
    by_language_groups: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    by_script_groups: Dict[str, List[Dict[str, Any]]] = defaultdict(list)

    for sample in samples:
        cer = compute_cer(sample.reference_text, sample.hypothesis_text)
        wer = compute_wer(sample.reference_text, sample.hypothesis_text)

        f_matched, f_total, f_missing, f_mismatched = _score_dict_accuracy(
            sample.expected_fields, sample.extracted_fields
        )
        n_matched, n_total, n_missing, n_mismatched = _score_dict_accuracy(
            sample.expected_normalized, sample.actual_normalized
        )

        failures = _categorize_sample_failures(
            sample,
            cer=cer,
            wer=wer,
            missing_fields=f_missing,
            mismatched_fields=f_mismatched,
            missing_norm=n_missing,
            mismatched_norm=n_mismatched,
        )

        record = {
            "sample_id": sample.sample_id,
            "language": sample.language,
            "script": sample.script,
            "dataset_source": sample.dataset_source,
            "dataset_license": sample.dataset_license,
            "is_synthetic": sample.is_synthetic,
            "cer": cer,
            "wer": wer,
            "field_extraction_accuracy": (f_matched / f_total) if f_total > 0 else None,
            "normalization_accuracy": (n_matched / n_total) if n_total > 0 else None,
            "field_matched": f_matched,
            "field_total": f_total,
            "norm_matched": n_matched,
            "norm_total": n_total,
            "failure_categories": failures,
        }
        per_sample_records.append(record)
        by_language_groups[sample.language].append(record)
        by_script_groups[sample.script].append(record)

    summary = _summarize_group(per_sample_records)
    by_language = {
        lang: _summarize_group(recs)
        for lang, recs in sorted(by_language_groups.items())
    }
    by_script = {
        script: _summarize_group(recs)
        for script, recs in sorted(by_script_groups.items())
    }

    public_per_sample = [
        {
            "sample_id": r["sample_id"],
            "language": r["language"],
            "script": r["script"],
            "dataset_source": r["dataset_source"],
            "dataset_license": r["dataset_license"],
            "is_synthetic": r["is_synthetic"],
            "cer": r["cer"],
            "wer": r["wer"],
            "field_extraction_accuracy": r["field_extraction_accuracy"],
            "normalization_accuracy": r["normalization_accuracy"],
            "failure_categories": r["failure_categories"],
        }
        for r in per_sample_records
    ]

    result: Dict[str, Any] = {
        "bucket": bucket_name,
        "status": "EVALUATED" if samples else "EMPTY",
        "is_synthetic": is_synthetic,
        "production_representative": not is_synthetic,
        "representativeness_label": representativeness_label,
        "dataset_sources": sorted({s.dataset_source for s in samples}),
        "dataset_licenses": sorted({s.dataset_license for s in samples}),
        **summary,
        "by_language": by_language,
        "by_script": by_script,
        "samples": public_per_sample,
    }
    if is_synthetic:
        result["non_production_warning"] = SYNTHETIC_NON_PRODUCTION_WARNING
    return result


def evaluate_indic_samples(samples: List[IndicEvalSample]) -> Dict[str, Any]:
    """Evaluate Indic OCR samples while strictly isolating synthetic vs real-world results.

    Never blends synthetic and real-world metrics into a combined accuracy score.
    Synthetic results are explicitly labeled as non-production-representative.
    """
    synthetic_samples = [s for s in samples if s.is_synthetic]
    real_world_samples = [s for s in samples if not s.is_synthetic]

    return {
        "synthetic": _evaluate_bucket(synthetic_samples, is_synthetic=True),
        "real_world": _evaluate_bucket(real_world_samples, is_synthetic=False),
        "overall_counts": {
            "total_samples": len(samples),
            "synthetic_samples": len(synthetic_samples),
            "real_world_samples": len(real_world_samples),
        },
        "strictly_separated": True,
        "synthetic_label": SYNTHETIC_REPRESENTATIVENESS_LABEL,
        "synthetic_warning": SYNTHETIC_NON_PRODUCTION_WARNING,
    }
