"""Loop 11 regression tests for sidecar scheme parity and desktop IPC handler uniqueness."""
from __future__ import annotations

import re
import sys
from pathlib import Path

import pytest

REPO_ROOT = Path(__file__).resolve().parent.parent
SIDECAR_DIR = REPO_ROOT / "sidecar"
if str(SIDECAR_DIR) not in sys.path:
    sys.path.insert(0, str(SIDECAR_DIR))

import docuready_sidecar as sidecar  # noqa: E402


UI_SCHEME_IDS = [
    "odisha_post_matric",
    "general_scholarship",
    "nsp_central_sector_scholarship_advisory",
    "odisha_madhu_babu_pension_advisory",
    "nsap_ignoaps_advisory",
    "nsap_ignwps_advisory",
    "pm_kisan_advisory",
    "odisha_cm_kisan_kalia_advisory",
    "udid_adip_advisory",
    "odisha_bbsa_disability_advisory",
    "pmay_gramin_advisory",
    "odisha_subhadra_advisory",
    "mgnregs_livelihood_advisory",
]


@pytest.mark.parametrize("scheme_id", UI_SCHEME_IDS)
def test_all_ui_schemes_resolve_in_sidecar(scheme_id: str) -> None:
    cfg = sidecar._resolve_scheme_config(scheme_id)
    assert cfg.name
    if scheme_id.endswith("_advisory"):
        assert cfg.enforce_income_ceiling is False
        assert cfg.mandatory_documents == []


def test_unknown_scheme_id_still_rejected() -> None:
    with pytest.raises(ValueError, match="Unsupported scheme_id"):
        sidecar._resolve_scheme_config("nonexistent_scheme_xyz")


def test_ipc_ts_no_duplicate_corrections_record_handler() -> None:
    ipc_ts = (REPO_ROOT / "apps/desktop/src/main/ipc.ts").read_text(encoding="utf-8")
    matches = re.findall(r'ipcMain\.handle\(\s*["\']corrections:record["\']', ipc_ts)
    assert len(matches) == 1
