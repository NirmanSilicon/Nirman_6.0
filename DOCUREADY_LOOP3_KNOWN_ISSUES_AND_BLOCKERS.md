# DocuReady × NIRMAN 6.0 — Loop 3 Known Issues & Blockers

## 1. Release / Compliance Blockers (OPEN)

1. **`C-LIC-01` — `pymupdf==2.1` AGPLv3 Distribution Clearance (OPEN)**
   - `PyMuPDF` (`fitz`) remains the active PDF backend under AGPLv3.
   - Public/external binary distribution remains blocked until legal/licensing clearance is obtained or `pymupdf` is replaced with a permissively licensed backend.

2. **Packaged Desktop & Sidecar Artifacts Not Built in `Nirman_6.0` (OPEN FOR PACKAGING)**
   - `apps/desktop/out/DocuReady-win32-x64/DocuReady.exe` and `sidecar/dist/docuready_sidecar/docuready_sidecar.exe` are not built in the `Nirman_6.0` working directory (`apps/desktop/out/` and `sidecar/dist/` are gitignored).
   - As a result, `tests/test_loop09_release_integrity.py` (2 tests) and `tests/test_loop10_demo_reliability.py::test_release_deliverables_presence_and_integrity` (1 test) fail in `Nirman_6.0` when run against the unbuilt tree, and the desktop packaged-sidecar test logs a skip notice.

3. **Clean-Machine Windows Qualification (OPEN)**
   - No isolated clean Windows VM installation/launch/uninstall test of `DocuReady-Setup.exe` was executed during Loop 3.

## 2. Non-Blocking Warnings / Observations

- `tests/test_match_grades_clock.py` caught two `date.today()` calls in `src/docuready/rules/governance.py` during the initial Loop 3 full `pytest` run; both were removed so `governance.py` enforces explicit deterministic `as_of` handling (`32 passed` in `test_scheme_governance.py` + `test_match_grades_clock.py`).
- Standard pytest deprecation warnings (`pytest_asyncio` loop scope, `anyio` `CallSpec2`, `fitz` `FutureWarning`) remain non-fatal.
