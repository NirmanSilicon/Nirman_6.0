"""Tests for Workstream G: Indic OCR Normalization and Script Routing."""

import re
from docuready.normalize.normalizer import (
    normalize_indic_numerals,
    normalize_income,
    parse_and_normalize_date,
)
from docuready.ingest.script_router import (
    ScriptSpec,
    detect_unicode_script,
    get_registered_scripts,
    register_indic_script,
    unregister_indic_script,
)


def test_normalize_indic_numerals_odia_and_devanagari():
    assert normalize_indic_numerals("୨୦୨୬-୧୧-୨୯") == "2026-11-29"
    assert normalize_indic_numerals("१,२५,०००") == "1,25,000"


def test_normalize_income_indian_formats():
    assert normalize_income("₹1,25,000") == 125000.0
    assert normalize_income("1.5 Lakh") == 150000.0
    assert normalize_income("2 Crore") == 20000000.0


def test_parse_indian_date_formats():
    d1, st1, _ = parse_and_normalize_date("29/11/2026")
    d2, st2, _ = parse_and_normalize_date("29-11-2026")
    d3, st3, _ = parse_and_normalize_date("2026-11-29")
    assert d1.isoformat() == "2026-11-29" and st1 == "VALID"
    assert d2.isoformat() == "2026-11-29" and st2 == "VALID"
    assert d3.isoformat() == "2026-11-29" and st3 == "VALID"


def test_script_router_detects_mixed_and_supports_registration():
    res = detect_unicode_script("Name: ଆଶା ଦେବୀ / आशा देवी")
    assert res["is_mixed"] is True
    assert "ORI" in res["primary_script"] or "ori" in res["detected_lang"]

    spec = ScriptSpec(
        script_id="TEST_BENGALI",
        count_key="bengali",
        tesseract_lang="ben",
        block_pattern=re.compile(r"[\u0980-\u09FF]"),
        letter_pattern=re.compile(r"[\u0985-\u09B9]"),
    )
    register_indic_script(spec)
    assert "TEST_BENGALI" in get_registered_scripts()
    assert unregister_indic_script("TEST_BENGALI") is True
