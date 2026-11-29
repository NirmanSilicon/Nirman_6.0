RESOURCE_ALIASES = {
    "company files": "company_files",
    "company file": "company_files",
    "financial database": "financial_db",
    "customer records": "customer_records",
    "public research": "public",
    "support api": "support_api",
    "research api": "research_api",
    "internal api": "internal_api",
}


def normalize_resource(resource: str) -> str:
    readable = " ".join(
        resource.strip().lower().replace("_", " ").replace("-", " ").split()
    )
    return RESOURCE_ALIASES.get(readable, readable.replace(" ", "_"))


def check_permission(agent: dict | None, action_type: str, resource: str) -> tuple[bool, str | None]:
    if not agent:
        return False, "Agent is not registered."
    if not agent.get("active"):
        return False, "Agent is inactive."
    required_permission = f"{action_type.strip().lower()}:{normalize_resource(resource)}"
    if required_permission not in agent.get("permissions", []):
        return False, "Agent lacks permission for this action and resource."
    return True, None
