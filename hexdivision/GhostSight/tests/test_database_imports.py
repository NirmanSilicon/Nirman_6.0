"""Each module must import cleanly on its own, in a fresh Python."""

import subprocess
import sys

import pytest


@pytest.mark.parametrize(
    "module",
    [
        "ghostsight.database.store",
        "ghostsight.database.scan_sync",
        "ghostsight.database.importer",
        "ghostsight.reporting.generator",
        "ghostsight.main",
    ],
)
def test_module_imports_first(module: str) -> None:
    result = subprocess.run(
        [sys.executable, "-c", f"import {module}"],
        capture_output=True,
        text=True,
    )

    assert result.returncode == 0, result.stderr
