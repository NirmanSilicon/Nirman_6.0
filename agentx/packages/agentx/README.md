# agentx

Deterministic execution guard and live Guard-Token telemetry SDK for AI web scrapers and multi-agent pipelines.

## Install (editable local)

```bash
pip install -e ./packages/agentx
```

## Quickstart

```python
from agentx import AgentXGuard, AgentXPolicyError

guard = AgentXGuard.init(
    task="scrape_vendor_portal",
    allowed_domains=["127.0.0.1", "localhost"],
    allowed_tools=["fetch_page", "extract_summary"],
    allowed_paths=["invoices/INV-2026-0042.json"],
    collector_url="http://127.0.0.1:8010",
)
print("Paste this Guard Token in the Agent-X Tracker:", guard.token)
```

> Note: When publishing publicly to `pypi.org`, if `agentx` is already claimed on PyPI, set `name = "agentx-guard"` in `pyproject.toml` before uploading while keeping `import agentx` intact.
