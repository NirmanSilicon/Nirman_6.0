# DocuReady — Known Issues & Blockers (NIRMAN 6.0 `Smarak`)

1. **Licensing Gate (`C-LIC-01` — OPEN):** `pymupdf` (`AGPLv3`) remains the active PDF backend; `PdfiumPageBackend.get_words()` is not yet complete. Public or commercial binary distribution is **NOT legally cleared**.
2. **Clean-Machine Windows Qualification (NOT RUN on integrated SHA):** `Setup.exe` / portable ZIP installation on a clean Windows VM without dev tools has not been executed on the final `Smarak` commit.
3. **Pre-existing `14c6d77` vs `559ae4a` Pack-Engine Test Divergence:** Four legacy test modules (`test_a5_document_slots.py`, `test_a6_applicant_workflow.py`, `test_extractor.py`, `test_subhadra_pack.py`) and `PackExecutionEngine`-era tests (`test_a4_pack_default_pipeline.py`, `test_pack_matrix.py`, `test_tesseract_discovery.py`, `test_loop41_inprocess_reliability.py`, `test_primitives.py`, `test_slot_validation.py`) fail against the `559ae4a` migration baseline and require dedicated reconciliation if `PackExecutionEngine` is re-enabled.
4. **Independent Reviewer Sign-off:** Formal review by Akriti & Susmita on the integrated `Smarak` SHA is pending.
5. **Pytest `asyncio_default_fixture_loop_scope` / `fitz` Deprecation Warnings:** Non-blocking warnings remain in test output.
