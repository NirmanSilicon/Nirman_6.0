import re


MAX_POLICY_CHARS = 50000
MAX_EVIDENCE_PER_CATEGORY = 3
MAX_UNCLEAR_EXCERPTS = 5


POLICY_CATEGORIES = (
    {
        "key": "personal_information",
        "title": "Personal information collected",
        "description": "What details or identifiers the policy says it collects.",
        "guidance": "Check the surrounding text for the specific details collected and how they are obtained.",
        "patterns": (
            r"\b(?:personal (?:information|data)|personally identifiable information|information|data)\b.{0,80}\b(?:collect(?:s|ed|ing)?|gather(?:s|ed|ing)?|obtain(?:s|ed|ing)?)\b",
            r"\b(?:collect(?:s|ed|ing)?|gather(?:s|ed|ing)?|obtain(?:s|ed|ing)?)\b.{0,80}\b(?:personal (?:information|data)|personally identifiable information|information|data|identifiers?)\b",
            r"\b(?:information|data) we collect\b",
            r"\b(?:information|data) you provide\b",
            r"\b(?:collect(?:s|ed|ing)?|gather(?:s|ed|ing)?|obtain(?:s|ed|ing)?)\b.{0,50}\b(?:name|email address|phone number|ip address|device identifier|account details)\b",
        ),
    },
    {
        "key": "purposes",
        "title": "Purpose of data use",
        "description": "Why the service says it uses or processes information.",
        "guidance": "Compare the stated reasons with the service features you use and look for purposes that are optional.",
        "patterns": (
            r"\b(?:use|uses|using|used|process|processes|processing)\b.{0,80}\b(?:information|data|personal|service|advertising|marketing)\b",
            r"\b(?:to provide|to improve|to operate|for the purpose of|in order to)\b",
            r"\bpurposes? of (?:processing|using|collecting)\b",
        ),
    },
    {
        "key": "third_party_sharing",
        "title": "Third-party sharing",
        "description": "Whether the text mentions sharing information with other organizations.",
        "guidance": "Look for who receives information, what they do with it, and whether the policy names them.",
        "patterns": (
            r"\bthird[- ]part(?:y|ies)\b",
            r"\bshare[sd]?\b.{0,80}\b(?:information|data|partner|provider|affiliate|advertiser)\b",
            r"\bdisclos(?:e|es|ed|ure)\b.{0,80}\b(?:information|data|third[- ]part(?:y|ies))\b",
            r"\bservice providers?\b",
            r"\baffiliates?\b",
            r"\bsell(?:s|ing)?\b.{0,60}\b(?:information|data)\b",
        ),
    },
    {
        "key": "location_and_tracking",
        "title": "Location and tracking",
        "description": "References to location details, cookies, analytics, or tracking technologies.",
        "guidance": "Check which technologies or location details are involved and whether settings can limit them.",
        "patterns": (
            r"\blocation(?:al)?\b",
            r"\bgps\b",
            r"\bcookies?\b",
            r"\btrack(?:s|ing|ed)?\b",
            r"\banalytics\b",
            r"\badvertising (?:id|identifier|technology)\b",
            r"\bpixels?\b",
            r"\bgeolocation\b",
        ),
    },
    {
        "key": "retention",
        "title": "Data retention",
        "description": "How long information may be kept or when it may be deleted.",
        "guidance": "Look for a time period or a specific event that triggers deletion.",
        "patterns": (
            r"\bretention\b",
            r"\bretain(?:s|ed|ing)?\b",
            r"\bkeep(?:s|ing)?\b.{0,50}\b(?:data|information|records)\b",
            r"\bstore[sd]?\b.{0,50}\b(?:data|information|records)\b",
            r"\bdelete[sd]?\b.{0,70}\b(?:after|when|once|request|account|data|information)\b",
            r"\bas long as (?:necessary|required|needed)\b",
        ),
    },
    {
        "key": "user_rights",
        "title": "User rights and deletion options",
        "description": "Ways the policy says people can access, change, remove, or limit use of data.",
        "guidance": "Check how to make a request, whether there are deadlines, and what exceptions may apply.",
        "patterns": (
            r"\b(?:your|user|data subject) rights\b",
            r"\baccess\b.{0,50}\b(?:your|personal|data|information)\b",
            r"\bcorrect(?:ion)?\b.{0,50}\b(?:data|information|record)\b",
            r"\b(?:delete|erase|remove)\b.{0,50}\b(?:your|personal|data|information|account)\b",
            r"\bopt[- ]out\b",
            r"\bwithdraw(?:al)? (?:your )?consent\b",
            r"\brequest a copy\b",
            r"\bdata protection rights\b",
        ),
    },
)


UNCLEAR_LANGUAGE = (
    (r"\bincluding but not limited to\b", "This phrase leaves the examples open-ended."),
    (r"\bas necessary\b", "The text does not specify what determines necessity."),
    (r"\bfrom time to time\b", "This phrase does not say when or how often something may change."),
    (r"\bother purposes\b", "The text refers to additional purposes without naming them here."),
    (r"\bbusiness partners?\b", "The text may not identify which organizations this includes."),
    (r"\bat our discretion\b", "This phrase leaves the decision to the organization."),
    (r"\bwhere permitted by law\b", "The policy does not specify the relevant situations in this excerpt."),
    (r"\bmay (?:collect|use|share|disclose|retain)\b", "The wording describes a possibility without saying when it applies."),
)


_CATEGORY_PATTERNS = {
    category["key"]: tuple(re.compile(pattern, re.IGNORECASE) for pattern in category["patterns"])
    for category in POLICY_CATEGORIES
}
_UNCLEAR_PATTERNS = tuple(
    (re.compile(pattern, re.IGNORECASE), explanation)
    for pattern, explanation in UNCLEAR_LANGUAGE
)


def _policy_sentences(text):
    return [
        sentence.strip()
        for sentence in re.split(r"(?<=[.!?])\s+|\n+", text.strip())
        if sentence.strip()
    ]


def _excerpt(text, max_length=360):
    text = " ".join(text.split())
    if len(text) <= max_length:
        return text
    return text[:max_length - 4].rsplit(" ", 1)[0] + "..."


def analyze_policy(text):
    """Return keyword-based topic indicators and excerpts without saving input."""
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Paste some privacy policy text to analyze.")
    if len(text) > MAX_POLICY_CHARS:
        raise ValueError(f"Keep the pasted policy under {MAX_POLICY_CHARS:,} characters.")

    sentences = _policy_sentences(text)
    categories = []
    for category in POLICY_CATEGORIES:
        patterns = _CATEGORY_PATTERNS[category["key"]]
        evidence = []
        for sentence in sentences:
            if any(pattern.search(sentence) for pattern in patterns):
                evidence.append(_excerpt(sentence))
                if len(evidence) == MAX_EVIDENCE_PER_CATEGORY:
                    break

        found = bool(evidence)
        categories.append({
            "title": category["title"],
            "description": category["description"],
            "found": found,
            "status": "Language found" if found else "No clear language found",
            "summary": (
                category["guidance"]
                if found else
                "These keyword rules did not find a clear reference. The topic may be described using different wording."
            ),
            "evidence": evidence,
        })

    unclear_sections = []
    for sentence in sentences:
        reasons = [
            explanation
            for pattern, explanation in _UNCLEAR_PATTERNS
            if pattern.search(sentence)
        ]
        if reasons:
            unclear_sections.append({
                "excerpt": _excerpt(sentence),
                "reasons": reasons,
            })
            if len(unclear_sections) == MAX_UNCLEAR_EXCERPTS:
                break

    return {
        "categories": categories,
        "unclear_sections": unclear_sections,
    }
