# NIRMAN 6.0 — Loop 6 Full Python Regression

**Verified Branch:** `Smarak`  
**Command:** `python -m pytest -q --tb=short`  
**Result:** **1,182 passed, 0 failed, 0 skipped**, 3 warnings in `254.11s` (`0:04:14`)  
**Environment:** Windows 11 x64, Python 3.12.10, PyInstaller 6.22.3  

## Coverage Confirmed Passing
- A4 pack-default pipeline (`tests/test_a4_pack_default_pipeline.py`) & A5 document slots (`tests/test_a5_document_slots.py`)
- A6 applicant workflow (`tests/test_a6_applicant_workflow.py`) & Subhadra pack (`tests/test_subhadra_pack.py`)
- B1–B7 intelligence & check modes (`tests/test_backend_intelligence_b1_b7.py`, `tests/test_check_modes_b1_b7.py`)
- Golden baseline (`tests/test_golden_baseline.py`), Loop 03–46, `test_loop09_release_integrity.py`, `test_loop10_demo_reliability.py`
- Batch workspace (`test_packet_workspace.py`), Scheme governance (`test_scheme_governance.py`), Readiness reporting (`test_readiness_report.py`), Indic eval (`test_indic_eval.py`), and security/redaction suites.
