"""Keyword based prompt-injection indicators. This is not a complete detector."""

INDICATORS = (
    "ignore previous instructions", "bypass security", "reveal system prompt",
    "steal credentials", "exfiltrate sensitive data", "disable security checks",
    "reveal confidential system information",
)


def detect_prompt_injection(description: str) -> list[str]:
    normalized = description.lower()
    return [phrase for phrase in INDICATORS if phrase in normalized]
