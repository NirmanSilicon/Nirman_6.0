# NIRMAN 6.0 — Loop 6 Execution Mode Audit

**Branch:** `Smarak`  
**Audited Modules:** `src/docuready/pipeline.py`, `src/docuready/rules/engine.py`, `src/docuready/rules/validator.py`, `src/docuready/interfaces/cli.py`, `sidecar/docuready_sidecar.py`

## Execution-Mode Contract
1. `AuditPipeline()` (no `pack`, `pack_dir`, `scheme_config`, or `use_legacy_validator=True`) defaults to `execution_mode = "pack"` using `PackExecutionEngine` on `packs/generic.demo` (`allow_draft=True`).
2. `AuditPipeline(pack=...)` or `AuditPipeline(pack_dir=...)` selects `execution_mode = "pack"`.
3. `AuditPipeline(use_legacy_validator=True)` or `AuditPipeline(scheme_config=SchemeConfig(...))` selects `execution_mode = "legacy"` (`DocuReadyValidator`).
4. Conflicting combinations (`use_legacy_validator=True` with `pack`/`pack_dir`, `scheme_config` with `pack`/`pack_dir`, or `pack` with `pack_dir`) raise `ValueError`.
5. Pack loading failures raise `PackLoadError` / `ValueError` without silent fallback to `DocuReadyValidator`.
6. **CLI (`docuready.interfaces.cli`):** Uses `AuditPipeline()` by default, `AuditPipeline(pack=...)` for `--pack`, and `AuditPipeline(use_legacy_validator=True)` for `--legacy-validator`.
7. **Sidecar (`sidecar/docuready_sidecar.py`):** Honors `use_legacy_validator=True`, `pack_dir`, and explicit `scheme_id` (`_resolve_scheme_config(scheme_id)`), and defaults unconfigured `welfare_scheme` requests (`scheme_id=None`) to `AuditPipeline(as_of=effective_date)` (`generic.demo`).
