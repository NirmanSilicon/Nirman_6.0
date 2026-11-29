def resource_sensitivity(resource: str) -> str:
    aliases = {
        "public": "low",
        "public research": "low",
        "company_files": "high",
        "company files": "high",
        "financial_db": "critical",
        "financial database": "critical",
        "customer_records": "high",
        "customer records": "high",
        "support_api": "low",
        "research_api": "low",
        "internal_api": "medium",
        "external_endpoint": "medium",
    }
    return aliases.get(resource.lower(), "medium")


def calculate_risk(
    action_type: str,
    resource: str,
    indicators: list[str],
    file_scan: dict | None = None,
) -> tuple[int, list[str]]:
    score, factors = 8, []
    if action_type in {"delete_file", "write_file"}:
        score += 35
        factors.append("Destructive or modifying action")
    if action_type == "access_database":
        score += 30
        factors.append("Database access")
    if action_type == "send_external_data" or "external" in resource.lower():
        score += 60
        factors.append("External data transfer")
    sensitivity = resource_sensitivity(resource)
    if sensitivity == "high":
        score += 20
        factors.append("High-sensitivity resource")
    elif sensitivity == "critical":
        score += 35
        factors.append("Critical-sensitivity resource")
    if indicators:
        score += 90
        factors.append("Prompt injection indicators: " + ", ".join(indicators))
    if file_scan:
        score += 5
        factors.append("File attachment included")
        if file_scan.get("verdict") == "SUSPICIOUS":
            score += 80
            factors.append("Suspicious file content detected")
    return min(score, 100), factors


def category_for(score: int) -> str:
    if score < 30:
        return "LOW"
    if score < 60:
        return "MEDIUM"
    if score < 80:
        return "HIGH"
    return "CRITICAL"
