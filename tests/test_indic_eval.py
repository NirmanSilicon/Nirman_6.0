"""Comprehensive tests for Indic OCR Evaluation & Language Quality Harness."""

from __future__ import annotations

import pytest

from docuready.evidence.indic_eval import (
    REAL_WORLD_REPRESENTATIVENESS_LABEL,
    SYNTHETIC_REPRESENTATIVENESS_LABEL,
    IndicEvalSample,
    compute_cer,
    compute_wer,
    evaluate_indic_samples,
)
from docuready.normalize.normalizer import (
    normalize_income,
    normalize_indic_numerals,
    parse_and_normalize_date,
)


def test_compute_cer_exact_and_edge_cases() -> None:
    assert compute_cer("AARAV SHARMA", "AARAV SHARMA") == 0.0
    assert compute_cer("", "") == 0.0
    assert compute_cer("   \t\n ", "  ") == 0.0
    assert compute_cer("", "HALLUCINATED") == 1.0
    assert compute_cer("ODISHA", "") == 1.0
    # Whitespace runs collapse to single space
    assert compute_cer("AARAV   SHARMA", "AARAV SHARMA") == 0.0


def test_compute_cer_levenshtein_math_and_unclamped_blowup() -> None:
    # 1 substitution in 3 chars -> 1/3
    assert compute_cer("CAT", "CAR") == pytest.approx(1.0 / 3.0)
    # 1 insertion in 3 chars -> 1/3
    assert compute_cer("CAT", "CATS") == pytest.approx(1.0 / 3.0)
    # 1 deletion in 3 chars -> 1/3
    assert compute_cer("CAT", "AT") == pytest.approx(1.0 / 3.0)
    # Classic kitten -> sitting: 3 edits / 6 chars = 0.5
    assert compute_cer("kitten", "sitting") == pytest.approx(0.5)
    # Unclamped when hypothesis is much longer than reference (no min(1.0, ...) masking)
    cer_blowup = compute_cer("AB", "ABCDEFGH")
    assert cer_blowup == pytest.approx(3.0)
    assert cer_blowup > 1.0


def test_compute_wer_levenshtein_math_and_edge_cases() -> None:
    assert compute_wer("GOVERNMENT OF ODISHA", "GOVERNMENT OF ODISHA") == 0.0
    assert compute_wer("", "") == 0.0
    assert compute_wer("   ", "\n\t") == 0.0
    assert compute_wer("", "EXTRA WORDS") == 1.0
    assert compute_wer("ONE TWO", "") == 1.0
    # 1 word substitution out of 3 words
    assert compute_wer("GOVERNMENT OF ODISHA", "GOVERNMENT OF INDIA") == pytest.approx(1.0 / 3.0)
    # 1 substitution + 1 insertion out of 3 words = 2/3
    assert compute_wer("A B C", "A D C E") == pytest.approx(2.0 / 3.0)
    # Unclamped word-level blowup
    assert compute_wer("ONE", "ONE TWO THREE") == pytest.approx(2.0)


def test_compute_cer_and_wer_unicode_nfc_normalization() -> None:
    # Latin decomposed e + combining acute vs precomposed é
    assert compute_cer("Cafe\u0301", "Caf\u00e9") == 0.0
    assert compute_wer("Cafe\u0301 Odisha", "Caf\u00e9 Odisha") == 0.0

    # Odia split vowel sign (େ + ା) vs composed ୋ (U+0B4B)
    odia_decomposed = "\u0B15\u0B47\u0B3E\u0B1F\u0B3F"
    odia_composed = "\u0B15\u0B4B\u0B1F\u0B3F"
    assert odia_decomposed != odia_composed
    assert compute_cer(odia_decomposed, odia_composed) == 0.0
    assert compute_wer(odia_decomposed, odia_composed) == 0.0

    # Odia nukta form: ଡ + ଼ (U+0B21 U+0B3C) vs ଡ଼ (U+0B5C)
    assert compute_cer("\u0B21\u0B3C", "\u0B5C") == 0.0

    # Devanagari nukta form: क + ़ (U+0915 U+093C) vs क़ (U+0958)
    assert compute_cer("\u0915\u093C\u0932\u092E", "\u0958\u0932\u092E") == 0.0
    assert compute_wer("\u0915\u093C\u0932\u092E", "\u0958\u0932\u092E") == 0.0


def test_indic_eval_sample_dataclass_and_validation() -> None:
    sample = IndicEvalSample(
        sample_id="s-01",
        language="or",
        script="Odia",
        dataset_source="t4_2_indic_ocr",
        dataset_license="Apache-2.0",
        is_synthetic=True,
        reference_text="ଆଶା ଦେବୀ",
        hypothesis_text="ଆଶା ଦେବୀ",
        expected_fields={"applicant_name": "ଆଶା ଦେବୀ"},
        extracted_fields={"applicant_name": "ଆଶା ଦେବୀ"},
        expected_normalized={"applicant_name": "ଆଶା ଦେବୀ"},
        actual_normalized={"applicant_name": "ଆଶା ଦେବୀ"},
    )
    assert sample.sample_id == "s-01"
    assert sample.is_synthetic is True

    with pytest.raises(ValueError, match="is_synthetic must be a bool"):
        IndicEvalSample(
            sample_id="bad",
            language="en",
            script="Latin",
            dataset_source="src",
            dataset_license="MIT",
            is_synthetic="false",  # type: ignore[arg-type]
            reference_text="abc",
            hypothesis_text="abc",
        )


def test_indic_numerals_and_multilingual_evaluation() -> None:
    # Odia & Devanagari numerals normalized via DocuReady normalizer
    odia_date_raw = "୨୯-୧୧-୨୦୨୬"
    deva_income_raw = "₹१,२५,०००"
    odia_dt, status, _ = parse_and_normalize_date(normalize_indic_numerals(odia_date_raw))
    assert status == "VALID" and odia_dt is not None
    assert odia_dt.isoformat() == "2026-11-29"
    assert normalize_income(deva_income_raw) == 125000.0

    samples = [
        # English
        IndicEvalSample(
            sample_id="en-1",
            language="en",
            script="Latin",
            dataset_source="internal_pilot",
            dataset_license="Internal-Pilot",
            is_synthetic=False,
            reference_text="INCOME CERTIFICATE Rs 125000",
            hypothesis_text="INCOME CERTIFICATE Rs 125000",
            expected_fields={"annual_income": "Rs 125000"},
            extracted_fields={"annual_income": "Rs 125000"},
            expected_normalized={"annual_income": 125000.0},
            actual_normalized={"annual_income": 125000},
        ),
        # Hindi (Devanagari + Devanagari digits)
        IndicEvalSample(
            sample_id="hi-1",
            language="hi",
            script="Devanagari",
            dataset_source="internal_pilot",
            dataset_license="Internal-Pilot",
            is_synthetic=False,
            reference_text="नाम: आशा देवी आय: ₹१,२५,०००",
            hypothesis_text="नाम: आशा देवी आय: ₹१,२५,०००",
            expected_fields={"name": "आशा देवी", "annual_income": deva_income_raw},
            extracted_fields={"name": "आशा देवी", "annual_income": deva_income_raw},
            expected_normalized={"annual_income": 125000.0},
            actual_normalized={"annual_income": normalize_income(deva_income_raw)},
        ),
        # Odia (Odia script + Odia digits, with one digit error)
        IndicEvalSample(
            sample_id="or-1",
            language="or",
            script="Odia",
            dataset_source="internal_pilot",
            dataset_license="Internal-Pilot",
            is_synthetic=False,
            reference_text="ତାରିଖ: ୨୯-୧୧-୨୦୨୬",
            hypothesis_text="ତାରିଖ: ୨୯-୧୧-୨୦୩୬",
            expected_fields={"issue_date": "୨୯-୧୧-୨୦୨୬"},
            extracted_fields={"issue_date": "୨୯-୧୧-୨୦୩୬"},
            expected_normalized={"issue_date": "2026-11-29"},
            actual_normalized={"issue_date": "2036-11-29"},
        ),
        # Mixed-script (Odia + English)
        IndicEvalSample(
            sample_id="mix-1",
            language="or+en",
            script="Mixed",
            dataset_source="internal_pilot",
            dataset_license="Internal-Pilot",
            is_synthetic=False,
            reference_text="ନାମ ଆଶା ଦେବୀ / ASHA DEVI",
            hypothesis_text="ନାମ ଆଶା ଦେବୀ / ASHA DEVI",
            expected_fields={"name_or": "ଆଶା ଦେବୀ", "name_en": "ASHA DEVI"},
            extracted_fields={"name_or": "ଆଶା ଦେବୀ", "name_en": "ASHA DEVI"},
            expected_normalized={"name_en": "ASHA DEVI"},
            actual_normalized={"name_en": "ASHA DEVI"},
        ),
    ]

    report = evaluate_indic_samples(samples)
    rw = report["real_world"]
    assert rw["sample_count"] == 4
    assert rw["production_representative"] is True
    assert rw["mean_cer"] > 0.0
    assert rw["mean_wer"] > 0.0
    # 5 out of 6 expected fields matched across the 4 real-world samples
    assert rw["field_extraction_accuracy"] == pytest.approx(5.0 / 6.0)
    # 3 out of 4 expected normalized values matched
    assert rw["normalization_accuracy"] == pytest.approx(0.75)

    assert set(rw["by_language"].keys()) == {"en", "hi", "or", "or+en"}
    assert set(rw["by_script"].keys()) == {"Latin", "Devanagari", "Odia", "Mixed"}

    or_sample = next(s for s in rw["samples"] if s["sample_id"] == "or-1")
    assert "indic_numeral_error" in or_sample["failure_categories"]
    assert "field_extraction_mismatch" in or_sample["failure_categories"]
    assert "normalization_failure" in or_sample["failure_categories"]


def test_synthetic_and_real_world_strict_separation_and_labeling() -> None:
    # Synthetic samples look "perfect" (0.0 CER/WER, 100% accuracy);
    # real-world sample has significant OCR errors. They must NEVER be blended.
    synthetic_perfect = IndicEvalSample(
        sample_id="syn-1",
        language="or",
        script="Odia",
        dataset_source="t4_2_synthetic_corpus",
        dataset_license="Apache-2.0",
        is_synthetic=True,
        reference_text="ଓଡ଼ିଶା ସରକାର",
        hypothesis_text="ଓଡ଼ିଶା ସରକାର",
        expected_fields={"authority": "ଓଡ଼ିଶା ସରକାର"},
        extracted_fields={"authority": "ଓଡ଼ିଶା ସରକାର"},
        expected_normalized={"authority": "ଓଡ଼ିଶା ସରକାର"},
        actual_normalized={"authority": "ଓଡ଼ିଶା ସରକାର"},
    )
    real_world_noisy = IndicEvalSample(
        sample_id="rw-1",
        language="or",
        script="Odia",
        dataset_source="field_scan_pilot",
        dataset_license="CC-BY-4.0",
        is_synthetic=False,
        reference_text="ଓଡ଼ିଶା ସରକାର",
        hypothesis_text="ODISHA GOVT",
        expected_fields={"authority": "ଓଡ଼ିଶା ସରକାର"},
        extracted_fields={},
        expected_normalized={"authority": "ଓଡ଼ିଶା ସରକାର"},
        actual_normalized={},
    )

    report = evaluate_indic_samples([synthetic_perfect, real_world_noisy])

    assert report["strictly_separated"] is True
    # No blended top-level accuracy or CER/WER metrics
    for forbidden_top_key in (
        "mean_cer",
        "mean_wer",
        "field_extraction_accuracy",
        "normalization_accuracy",
    ):
        assert forbidden_top_key not in report

    assert report["overall_counts"] == {
        "total_samples": 2,
        "synthetic_samples": 1,
        "real_world_samples": 1,
    }

    syn = report["synthetic"]
    rw = report["real_world"]

    # Explicit non-production-representative labeling on synthetic bucket
    assert syn["bucket"] == "synthetic"
    assert syn["is_synthetic"] is True
    assert syn["production_representative"] is False
    assert syn["representativeness_label"] == SYNTHETIC_REPRESENTATIVENESS_LABEL
    assert "non-production-representative" in syn["non_production_warning"].lower()
    assert syn["mean_cer"] == 0.0
    assert syn["mean_wer"] == 0.0
    assert syn["field_extraction_accuracy"] == 1.0
    assert syn["normalization_accuracy"] == 1.0
    assert syn["failure_categories"] == {}
    assert syn["dataset_sources"] == ["t4_2_synthetic_corpus"]
    assert syn["dataset_licenses"] == ["Apache-2.0"]

    # Real-world bucket stays completely isolated from synthetic perfection
    assert rw["bucket"] == "real_world"
    assert rw["is_synthetic"] is False
    assert rw["production_representative"] is True
    assert rw["representativeness_label"] == REAL_WORLD_REPRESENTATIVENESS_LABEL
    assert rw["mean_cer"] == pytest.approx(compute_cer("ଓଡ଼ିଶା ସରକାର", "ODISHA GOVT"))
    assert rw["mean_cer"] > 0.5
    assert rw["field_extraction_accuracy"] == 0.0
    assert rw["normalization_accuracy"] == 0.0
    assert rw["failure_categories"]["script_confusion"] == 1
    assert rw["failure_categories"]["missing_field"] == 1
    assert rw["failure_categories"]["normalization_failure"] == 1
    assert rw["dataset_sources"] == ["field_scan_pilot"]
    assert rw["dataset_licenses"] == ["CC-BY-4.0"]


def test_only_synthetic_samples_keeps_real_world_bucket_empty() -> None:
    syn_only = [
        IndicEvalSample(
            sample_id="syn-only-1",
            language="hi",
            script="Devanagari",
            dataset_source="synthetic_gen",
            dataset_license="Apache-2.0",
            is_synthetic=True,
            reference_text="आधार संख्या",
            hypothesis_text="आधार संख्या",
        )
    ]
    report = evaluate_indic_samples(syn_only)

    assert report["synthetic"]["sample_count"] == 1
    assert report["synthetic"]["production_representative"] is False
    assert report["real_world"]["sample_count"] == 0
    assert report["real_world"]["status"] == "EMPTY"
    assert report["real_world"]["mean_cer"] is None
    assert report["real_world"]["mean_wer"] is None
    assert report["real_world"]["field_extraction_accuracy"] is None
    assert report["real_world"]["normalization_accuracy"] is None


def test_failure_categories_empty_hyp_and_blowup_and_empty_input() -> None:
    samples = [
        IndicEvalSample(
            sample_id="drop-1",
            language="hi",
            script="Devanagari",
            dataset_source="pilot",
            dataset_license="Internal",
            is_synthetic=False,
            reference_text="प्रमाण पत्र",
            hypothesis_text="",
            expected_fields={"doc_title": "प्रमाण पत्र"},
            extracted_fields={"doc_title": ""},
        ),
        IndicEvalSample(
            sample_id="blowup-1",
            language="en",
            script="Latin",
            dataset_source="pilot",
            dataset_license="Internal",
            is_synthetic=False,
            reference_text="AB",
            hypothesis_text="AB CDEFGH IJKL MNOP",
        ),
    ]
    report = evaluate_indic_samples(samples)
    rw = report["real_world"]
    assert rw["failure_categories"]["empty_hypothesis"] == 1
    assert rw["failure_categories"]["missing_field"] == 1
    assert rw["failure_categories"]["catastrophic_length_mismatch"] == 1

    empty_report = evaluate_indic_samples([])
    assert empty_report["overall_counts"] == {
        "total_samples": 0,
        "synthetic_samples": 0,
        "real_world_samples": 0,
    }
    assert empty_report["synthetic"]["status"] == "EMPTY"
    assert empty_report["real_world"]["status"] == "EMPTY"
