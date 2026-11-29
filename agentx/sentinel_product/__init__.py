"""Agent-X Product core package."""

from .adapters import ingest_payload, redact_text, redact_value
from .api import create_product_app, create_product_router
from .policy import CredentialBrokerStub, ProductEngine
from .risk import (
    analyze_untrusted_text,
    check_argument_taint,
    compile_dynamic_contract_from_prompt,
    evaluate_intent_alignment,
    is_path_in_scope,
    scan_secrets_and_entropy,
    shannon_entropy,
    validate_url_scope,
)
from .store import ProductStore

__all__ = [
    "CredentialBrokerStub",
    "ProductEngine",
    "ProductStore",
    "analyze_untrusted_text",
    "check_argument_taint",
    "compile_dynamic_contract_from_prompt",
    "create_product_app",
    "create_product_router",
    "evaluate_intent_alignment",
    "ingest_payload",
    "is_path_in_scope",
    "redact_text",
    "redact_value",
    "scan_secrets_and_entropy",
    "shannon_entropy",
    "validate_url_scope",
]
