"""Standalone agentx SDK for web-scraping, IFC taint enforcement, & Guard-Token telemetry."""

from .client import AgentXGuard, AgentXPolicyError
from .security import (
    analyze_untrusted_text,
    compile_dynamic_contract_from_prompt,
    is_path_in_scope,
    scan_secrets_and_entropy,
    shannon_entropy,
    validate_url_scope,
)

__all__ = [
    "AgentXGuard",
    "AgentXPolicyError",
    "analyze_untrusted_text",
    "compile_dynamic_contract_from_prompt",
    "is_path_in_scope",
    "scan_secrets_and_entropy",
    "shannon_entropy",
    "validate_url_scope",
]
__version__ = "0.2.0"
