# sentinel-guard

Deterministic execution guard and live Guard-Token telemetry SDK for AI web scrapers and multi-agent pipelines.

## Install (editable local)

```bash
pip install -e ./packages/sentinel-guard
```

## Quickstart

```python
from sentinel_guard import SentinelGuard, SentinelPolicyError

guard = SentinelGuard.init(
    task="scrape_vendor_portal",
    allowed_domains=["127.0.0.1", "localhost"],
    allowed_tools=["fetch_page", "extract_summary"],
    allowed_paths=["invoices/INV-2026-0042.json"],
    collector_url="http://127.0.0.1:8000",
)
print("Paste this Guard Token in the AgentX Tracker:", guard.token)
```
