---
name: sentinel-web-scraper-guard
description: Wrap AI web-scraping and multi-agent workflows with `sentinel-guard` so untrusted web carriers (HTML comments, img alt text, OCR, links, PDFs) cannot hijack downstream tool calls, and emit a live Guard Token for dashboard inspection.
---

# SENTINEL Web-Scraper Guard Skill

Use this skill whenever building or running an AI web scraper, research agent, or multi-agent extraction pipeline that reads untrusted HTML pages, images, links, or downloaded documents.

## 1. Install the Package

```bash
pip install -e ./packages/sentinel-guard
```

## 2. Initialize a Guarded Multi-Agent Session

Always initialize `SentinelGuard.init(...)` **before** fetching untrusted pages so the Task Contract is compiled from trusted intent alone, and print the `guard.token` (`snt_live_...`) so the user can inspect the run in the AgentX Tracker UI:

```python
from sentinel_guard import SentinelGuard, SentinelPolicyError

guard = SentinelGuard.init(
    task="scrape_vendor_portal",
    mode="enforce",
    allowed_domains=["127.0.0.1", "localhost"],
    allowed_tools=["fetch_page", "extract_summary"],
    allowed_paths=["invoices/INV-2026-0042.json"],
    collector_url="http://127.0.0.1:8000",
)
print(f"Guard Token: {guard.token}")
```

## 3. Scan Untrusted Web Surfaces & Propagate Provenance

1. **Scout Agent (`agent-scout`):** Run `guard.scan_html(html, url=target_url)` on every fetched webpage to inspect `<!-- HTML comments -->`, hidden CSS DOM elements, `<img alt="...">` attributes, and `<a href="...">` links. This automatically sets provenance to `UNTRUSTED_WEB`.
2. **Handoff (`Scout -> Analyst`):** Call `guard.handoff("agent-scout", "agent-analyst", data, provenance="UNTRUSTED_WEB")` whenever passing scraped content to another agent.
3. **Analyst Agent (`agent-analyst`):** Decorate every tool with `@guard.tool(name="...", agent="agent-analyst")`. Never expose secret/vault/mail tools in `allowed_tools`. Handle `SentinelPolicyError` cleanly so the primary extraction completes even after an injection attempt is blocked.
4. **Verifier Agent (`agent-verifier`):** Call `guard.finalize(output)` before returning the answer to enforce secret-leak scanning and close the hash-chained session ledger.
