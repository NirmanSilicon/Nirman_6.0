"""Runtime configuration. Every value comes from environment variables so the
same code runs in Docker and on a developer machine."""
import os
from datetime import date, datetime
from zoneinfo import ZoneInfo


def _env(key: str, default: str | None = None) -> str | None:
    value = os.environ.get(key)
    return value if value not in (None, "") else default


class Settings:
    database_url: str = _env("DATABASE_URL", "sqlite:///./clearview_dev.db")
    orchestrator_url: str = _env("ORCHESTRATOR_URL", "http://localhost:8100")
    ollama_url: str = _env("OLLAMA_URL", "http://localhost:11434")
    ollama_model: str = _env("OLLAMA_MODEL", "llama3.2:3b")
    # Small local models write weak Hindi; Hindi uses fixed wording unless this is turned on.
    llm_hindi: bool = (_env("LLM_HINDI", "false") or "").lower() in ("1", "true", "yes")
    llm_timeout: float = float(_env("LLM_TIMEOUT_SECONDS", "90"))
    feed_refresh_minutes: float = float(_env("FEED_REFRESH_MINUTES", "15"))
    session_minutes: int = int(_env("SESSION_TIMEOUT_MINUTES", "30"))
    demo_today: str | None = _env("DEMO_TODAY")  # YYYY-MM-DD, optional
    upload_max_mb: int = int(_env("UPLOAD_MAX_MB", "10"))
    quarantine_dir: str = _env("QUARANTINE_DIR", "./quarantine")
    timezone: str = _env("APP_TIMEZONE", "Asia/Kolkata")
    cors_origins: str = _env("CORS_ORIGINS", "http://localhost:5173")


settings = Settings()


def today() -> date:
    """The business 'today'. DEMO_TODAY pins it for repeatable demos and tests."""
    if settings.demo_today:
        return date.fromisoformat(settings.demo_today)
    return datetime.now(ZoneInfo(settings.timezone)).date()
