# agentx

Task-scoped execution guard, dynamic prompt contract compiler, information-flow taint quarantine, SSRF/path containment, Shannon entropy secret scanning, and live Guard-Token telemetry SDK for AI web scrapers and multi-agent pipelines.

## Install (editable local)

```bash
pip install -e ./packages/agentx
```

## Quickstart (Dynamic Scope from Trusted Prompt)

```python
from agentx import AgentXGuard, AgentXPolicyError

# Compile least-privilege scope from trusted intent BEFORE touching untrusted inputs
guard = AgentXGuard.from_prompt(
    "Scrape http://127.0.0.1:8010/sandbox-sites/catalog-alt and extract invoices/INV-2026-0042.json",
    collector_url="http://127.0.0.1:8010",
    enable_judge_llm=False,  # set True with OPENAI_API_KEY/GROQ_API_KEY/GEMINI_API_KEY for tighten-only judge
)
print("Paste this Guard Token in the Agent-X Audit / Tracker:", guard.token)
```

> Note: When publishing publicly to `pypi.org`, if `agentx` is already claimed on PyPI, set `name = "agentx-guard"` in `pyproject.toml` before uploading while keeping `import agentx` intact.
