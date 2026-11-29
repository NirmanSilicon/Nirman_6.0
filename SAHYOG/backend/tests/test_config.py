"""Focused tests for backend runtime database configuration."""

from __future__ import annotations

import pytest
from backend.app.core.config import Settings, get_settings
from sqlalchemy.engine import make_url


def test_fallback_database_url_is_credential_free(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("SAHYOG_DATABASE_URL", raising=False)
    settings = Settings(_env_file=None)

    parsed = make_url(settings.database_url)
    assert (
        settings.database_url
        == "postgresql+psycopg://sahyog_app@localhost:5432/sahyog_dev"
    )
    assert parsed.drivername == "postgresql+psycopg"
    assert parsed.username == "sahyog_app"
    assert parsed.password is None
    assert parsed.database == "sahyog_dev"
    assert "database_url" not in repr(settings)


def test_sahyog_database_url_overrides_fallback(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    override = (
        "postgresql+psycopg://sahyog_app:synthetic-local-pass@127.0.0.1:5432/sahyog_dev"
    )
    monkeypatch.setenv("SAHYOG_DATABASE_URL", override)
    get_settings.cache_clear()
    try:
        settings = get_settings()
        assert settings.database_url == override
        assert "synthetic-local-pass" not in repr(settings)
    finally:
        get_settings.cache_clear()


def test_empty_sahyog_database_url_preserves_empty_string_contract(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SAHYOG_DATABASE_URL", "")
    settings = Settings(_env_file=None)

    assert settings.database_url == ""
