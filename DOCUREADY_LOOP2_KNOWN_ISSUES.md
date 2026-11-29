# DocuReady × NIRMAN 6.0 — Loop 2 Known Issues & Open Blockers

1. **Legal Distribution Clearance (`C-LIC-01` — P0):** `pymupdf==2.1` (`AGPLv3`) remains `OPEN`; `PdfiumPageBackend.get_words()` raises `NotImplementedError`. Do not publicly distribute binaries until counsel clearance or permissive backend replacement.
2. **Environment-Dependent Tests in Clean Checkouts:**
   - `test_loop09_release_integrity.py` and `test_loop10_demo_reliability.py` require built `apps/desktop/out/DocuReady-win32-x64/` packaging artifacts.
   - `test_indic_applicant_extraction.py::test_40_synthetic_indic_fixtures_applicant_name_recall` and `test_loop12_benchmark_integrity.py::test_provenance_manifest_complete_and_valid` require untracked `research/loop11_benchmark/data/` fixtures.
3. **CI & Clean-Machine Windows Qualification:** Not yet run on the integrated `Nirman_6.0:Smarak` SHA.
4. **Scheme Clause Verification:** Existing and advisory welfare schemes remain `HUMAN_REVIEW_REQUIRED` / `SECONDARY_SOURCE_ONLY` / `UNVERIFIED` until 2026-27 Gazette/clause sign-off.
5. **Open Draft PR #6 (`feat/susmita-desktop-redesign`):** Left untouched on remote for explicit review.
