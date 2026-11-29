# Demo Screenshot Index — NIRMAN 6.0

All screenshots in `demo_evidence/screenshots/` were captured live from the packaged Electron desktop application (`apps/desktop/out/DocuReady-win32-x64/DocuReady.exe`) at `1360x860` using synthetic inputs only.

| Filename | Workflow | What It Demonstrates | Associated Demo Input | Actual Execution Status |
|---|---|---|---|---|
| `01_home_screen.png` | Startup / Home | Main application landing view and local-processing notice | None | PASS (0 overflow) |
| `02_new_check_modes.png` | Navigation / Mode Selection | Three-mode selector (`Single Document`, `Grouped Document`, `Welfare Scheme`) and scheme dropdown | None | PASS (0 overflow) |
| `03_single_doc_upload.png` | `single_document` | Staged file list, document type label, as-of date, and preflight readiness | `demo_assets/single_document/03_income_certificate_valid_synthetic.pdf` | PASS |
| `04_single_doc_results.png` | `single_document` | Clean single-document result (`100/100 READY FOR REVIEW`, `VALID` expiry tracker) | `demo_assets/single_document/03_income_certificate_valid_synthetic.pdf` | PASS (`NO_ISSUES_FOUND`) |
| `05_grouped_doc_conflict_results.png` | `grouped_documents` | Cross-document conflict detection (`50/100 NEEDS ATTENTION`, 5 items flagged) | `demo_assets/grouped_documents/bundle_c_conflicting_info_meera_sahoo/` (5 PDFs) | PASS (`NOT_READY`) |
| `06_welfare_scheme_selection.png` | `welfare_scheme` | Welfare scheme selector (`Odisha Post-Matric Scholarship`) and source-governance metadata | None | PASS |
| `07_welfare_scheme_complete_results.png` | `welfare_scheme` | Complete 6-document welfare packet passing all checks (`100/100 READY FOR REVIEW`) | `demo_assets/welfare_schemes/odisha_post_matric_complete/` (6 PDFs) | PASS (`NO_ISSUES_FOUND`) |
| `08_welfare_scheme_missing_results.png` | `welfare_scheme` | Missing mandatory document detection (`Income Certificate`, `Caste Certificate`) | `demo_assets/grouped_documents/bundle_b_missing_doc_rohan_patra/` (4 PDFs) | PASS (`NOT_READY`) |
| `09_ocr_png_results.png` | `single_document` (OCR) | PNG image upload processed via local Tesseract OCR (`OCR / Legibility Quality 94%`) | `demo_assets/ocr_samples/02_scanned_income_certificate.png` | PASS (`NEEDS_CHECKS`) |
| `10_incomplete_doc_results.png` | `single_document` (Negative) | Intentionally incomplete income certificate flagged for human review | `demo_assets/single_document/10_incomplete_income_declaration_synthetic.pdf` | PASS (`NEEDS_CHECKS`) |
