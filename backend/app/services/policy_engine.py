def enforce_policy(
    agent: dict | None,
    authorized: bool,
    indicators: list[str],
    risk_score: int,
    allow_max: int = 29,
    approval_max: int = 79,
    suspicious_file: bool = False,
) -> tuple[str, str]:
    if agent is None:
        return "BLOCK", "Agent is not registered."
    if not agent.get("active"):
        return "BLOCK", "Agent is inactive."
    if indicators:
        return "BLOCK", "Suspicious prompt injection instruction detected."
    if suspicious_file:
        return "BLOCK", "Suspicious file content detected by basic upload checks."
    if not authorized:
        return "BLOCK", "Agent lacks permission for this action and resource."
    if risk_score <= allow_max:
        return "ALLOW", "Agent is active, permission is present, and risk is low."
    if risk_score <= approval_max:
        return (
            "HUMAN APPROVAL",
            "Authorized action has elevated risk and needs administrator review.",
        )
    return "BLOCK", "Risk exceeds the configured approval limit."
