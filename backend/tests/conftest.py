"""Shared fixtures for IshiLens backend tests."""

import json
from pathlib import Path

import pytest


@pytest.fixture
def config() -> dict:
    """Load placeholder assumptions from constants.json."""
    config_path = Path(__file__).resolve().parent.parent / "app" / "config" / "constants.json"
    with open(config_path, "r", encoding="utf-8") as fh:
        return json.load(fh)
