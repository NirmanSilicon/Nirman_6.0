"""Indian number and date formatting for text the backend writes (OTH-4)."""
from datetime import date

MONTHS = {
    "en": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    "hi": ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
}


def group_in(n: float) -> str:
    """12345678 -> 1,23,45,678"""
    neg = n < 0
    s = f"{abs(round(n)):d}"
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        if head:
            parts.insert(0, head)
        s = ",".join(parts) + "," + tail
    return ("-" if neg else "") + s


def inr(n: float | None, lang: str = "en") -> str:
    if n is None:
        return "—"
    a = abs(n)
    lakh, crore = ("लाख", "करोड़") if lang == "hi" else ("lakh", "crore")
    if a >= 1e7:
        v = f"{n / 1e7:.2f}".rstrip("0").rstrip(".")
        return f"₹{v} {crore}"
    if a >= 1e5:
        v = f"{n / 1e5:.2f}".rstrip("0").rstrip(".")
        return f"₹{v} {lakh}"
    return f"₹{group_in(n)}"


def qty(n: float | None, unit: str = "") -> str:
    if n is None:
        return "—"
    s = group_in(n) if float(n).is_integer() or abs(n) >= 100 else f"{n:.1f}"
    return f"{s} {unit}".strip()


def day(d: date | str | None, lang: str = "en") -> str:
    if d is None:
        return "—"
    if isinstance(d, str):
        d = date.fromisoformat(d)
    return f"{d.day} {MONTHS[lang][d.month - 1]} {d.year}"
