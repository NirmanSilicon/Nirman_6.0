"""Guided conversational onboarding (feature 3.2, ONB-1 to ONB-12).

A schema-backed checklist decides what to ask next (deterministic rule).
Questions are fixed templates in English and Hindi. Answers are parsed into
strict values; consequential answers are shown back for confirmation before
they are saved as confirmed facts.
"""
from __future__ import annotations

import re

from pydantic import BaseModel, Field, ValidationError, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import llm
from .fmt import inr

INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
    "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
    "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi", "Jammu and Kashmir", "Puducherry",
]
STATE_ALIASES = {"orissa": "Odisha", "ओडिशा": "Odisha", "उड़ीसा": "Odisha", "गुजरात": "Gujarat",
                 "महाराष्ट्र": "Maharashtra", "पश्चिम बंगाल": "West Bengal", "दिल्ली": "Delhi"}

O = lambda value, en, hi, disabled=False: {"value": value, "en": en, "hi": hi, "disabled": disabled}  # noqa: E731

CHECKLIST: list[dict] = [
    {"key": "owner_name", "required": True, "kind": "text", "consequential": False,
     "q": {"en": "Hello! Welcome! Namaste! What should I call you?",
           "hi": "नमस्ते! आपका स्वागत है। मैं आपको किस नाम से बुलाऊँ?"}},
    {"key": "business_name", "required": True, "kind": "text", "consequential": False,
     "q": {"en": "Hey {owner_name}! What is the name of your business?",
           "hi": "{owner_name} जी, आपके व्यवसाय का नाम क्या है?"}},
    {"key": "sector", "required": True, "kind": "enum", "consequential": True,
     "q": {"en": "Nice name. Which sector does {business_name} belong to?",
           "hi": "बढ़िया नाम है। {business_name} किस क्षेत्र में काम करता है?"},
     "options": [O("manufacturing", "Manufacturing", "निर्माण (मैन्युफैक्चरिंग)"),
                 O("trading", "Trading (coming soon)", "व्यापार (जल्द आ रहा है)", True),
                 O("services", "Services (coming soon)", "सेवाएँ (जल्द आ रहा है)", True)]},
    {"key": "subtype", "required": True, "kind": "enum", "consequential": True,
     "q": {"en": "What kind of manufacturing do you do? If you are not sure, that's fine.",
           "hi": "आप किस तरह का निर्माण करते हैं? पक्का न पता हो तो भी ठीक है।"},
     "options": [O("plastic_packaging", "Plastic & polymer packaging", "प्लास्टिक व पॉलिमर पैकेजिंग"),
                 O("metal_parts", "Metal parts", "धातु के पुर्ज़े"),
                 O("textiles", "Textiles", "कपड़ा"),
                 O("food_processing", "Food processing", "खाद्य प्रसंस्करण"),
                 O("unknown", "Not sure", "पक्का नहीं पता")]},
    {"key": "products", "required": True, "kind": "list", "consequential": False,
     "q": {"en": "What do you make? A rough list is fine.",
           "hi": "आप क्या-क्या बनाते हैं? मोटी-मोटी सूची भी चलेगी।"},
     "examples": {"en": "e.g. HDPE bottles, jerry cans, food pouches", "hi": "जैसे: HDPE बोतलें, जेरी कैन, फ़ूड पाउच"}},
    {"key": "location", "required": True, "kind": "location", "consequential": True,
     "q": {"en": "Where is your factory? City and state is enough.",
           "hi": "आपकी फ़ैक्टरी कहाँ है? शहर और राज्य बता दीजिए।"},
     "examples": {"en": "e.g. Cuttack, Odisha", "hi": "जैसे: कटक, Odisha"}},
    {"key": "materials", "required": True, "kind": "list", "consequential": False,
     "q": {"en": "What raw materials do you buy?", "hi": "आप कौन-कौन सा कच्चा माल खरीदते हैं?"},
     "options": [O("HDPE", "HDPE", "HDPE"), O("LDPE", "LDPE", "LDPE"), O("PP", "PP", "PP"),
                 O("Masterbatch", "Masterbatch", "मास्टरबैच")], "multi": True},
    {"key": "main_suppliers", "required": False, "kind": "list", "consequential": False,
     "q": {"en": "Who are your main suppliers? Just names for now; details can come from your files.",
           "hi": "आपके मुख्य सप्लायर कौन हैं? अभी सिर्फ़ नाम काफ़ी हैं, बाकी जानकारी फ़ाइलों से आ जाएगी।"}},
    {"key": "customer_sectors", "required": True, "kind": "multi", "consequential": False,
     "q": {"en": "Who do you sell to?", "hi": "आप किसे बेचते हैं?"},
     "options": [O("food", "Food companies", "खाद्य कंपनियाँ"), O("pharma", "Pharma companies", "दवा कंपनियाँ"),
                 O("fmcg", "FMCG brands", "एफ़एमसीजी ब्रांड"), O("other", "Others", "अन्य")], "multi": True},
    {"key": "cash_for_purchases", "required": False, "kind": "money", "consequential": True,
     "q": {"en": "Roughly how much cash can you spend on urgent material purchases this month? An estimate is fine.",
           "hi": "इस महीने ज़रूरी माल की खरीद पर आप लगभग कितना नकद खर्च कर सकते हैं? अंदाज़ा भी चलेगा।"},
     "examples": {"en": "e.g. 5 lakh", "hi": "जैसे: 5 लाख"}},
]

FILE_STEP = {
    "key": "records", "required": True, "kind": "files",
    "q": {"en": "Now I need your records. Drop your Excel or CSV files here: stock, suppliers, rate quotes, "
                "product recipes (BOM), sales orders, production plan and incoming purchase orders. "
                "One workbook with many sheets is fine. I will show you everything before saving.",
          "hi": "अब मुझे आपके रिकॉर्ड चाहिए। अपनी Excel या CSV फ़ाइलें यहाँ डालें: स्टॉक, सप्लायर, रेट कोटेशन, "
                "उत्पाद की सामग्री (BOM), बिक्री ऑर्डर, उत्पादन योजना और आने वाले खरीद ऑर्डर। "
                "कई शीट वाली एक ही वर्कबुक भी चलेगी। सेव करने से पहले मैं सब कुछ आपको दिखाऊँगा।"},
}
DONE_Q = {"en": "Thank you, {owner_name}. I now understand how {business_name} works. Open Today to see what needs your attention.",
          "hi": "धन्यवाद, {owner_name} जी। अब मैं समझ गया हूँ कि {business_name} कैसे काम करता है। क्या ध्यान देने लायक है, यह देखने के लिए 'आज' खोलें।"}
CLARIFY = {"en": "Sorry, I could not understand that clearly. Could you pick an option or say it another way?",
           "hi": "माफ़ कीजिए, मैं ठीक से समझ नहीं पाया। कृपया कोई विकल्प चुनें या दूसरे तरीके से बताएँ।"}
CLARIFY_STATE = {"en": "Which state is {city} in?", "hi": "{city} किस राज्य में है?"}
REQUIRED_RECORD_CATEGORIES = ["inventory", "suppliers", "bom", "orders", "production_plan"]


# --- Strict schemas for extracted values (ONB-6) ---------------------------------------

class Location(BaseModel):
    city: str = Field(min_length=1, max_length=80)
    state: str

    @field_validator("state")
    @classmethod
    def known_state(cls, v: str) -> str:
        if v not in INDIAN_STATES:
            raise ValueError("unknown state")
        return v


class Money(BaseModel):
    amount: float = Field(ge=0, le=1e11)


# --- Parsing ---------------------------------------------------------------------------

def _clean_name(text: str) -> str:
    t = re.sub(r"(?i)^(hi|hello|namaste)[,! ]*", "", text.strip())
    t = re.sub(r"(?i)^(my name is|i am|i'm|this is|call me|it's|its)\s+", "", t)
    t = re.sub(r"^(मेरा नाम|मैं)\s*", "", t)
    t = re.sub(r"\s*(है|हूँ|हूं)\s*[।.]?$", "", t)
    return t.strip(" .,!।").strip()[:80]


def parse_money(text: str) -> float | None:
    t = text.lower().replace(",", "").replace("₹", "").replace("rs.", "").replace("rs", "").strip()
    t = t.replace("लाख", "lakh").replace("करोड़", "crore").replace("हज़ार", "k").replace("हजार", "k")
    mobj = re.search(r"(\d+(?:\.\d+)?)\s*(lakh|lac|l\b|crore|cr\b|k\b|thousand)?", t)
    if not mobj:
        return None
    n = float(mobj.group(1))
    unit = mobj.group(2) or ""
    if unit in ("lakh", "lac", "l"):
        n *= 1e5
    elif unit in ("crore", "cr"):
        n *= 1e7
    elif unit in ("k", "thousand"):
        n *= 1e3
    return n


def parse_list(text: str) -> list[str]:
    parts = re.split(r",|;|/|\band\b|\bor\b|\n|और|तथा", text)
    out = []
    for p in parts:
        p = p.strip(" .।-•*")
        if p and p.lower() not in {"etc", "आदि"} and p not in out:
            out.append(p[:80])
    return out


def parse_location(text: str) -> tuple[dict | None, str | None]:
    """Returns (location, missing) where missing names the part we still need."""
    raw = text.strip(" .।")
    state = None
    low = raw.lower()
    for alias, s in STATE_ALIASES.items():
        if alias in low:
            state = s
    for s in INDIAN_STATES:
        if s.lower() in low:
            state = s
    city_part = raw
    if state:
        city_part = re.sub(re.escape(state), "", raw, flags=re.I)
        for alias in STATE_ALIASES:
            city_part = city_part.replace(alias, "")
    city = city_part.replace(",", " ").strip(" .।")
    city = re.sub(r"\s+", " ", city)
    if not city and state:
        return {"city": "", "state": state}, "city"
    if not state:
        return {"city": city.title(), "state": ""}, "state"
    try:
        loc = Location(city=city.title(), state=state)
        return loc.model_dump(), None
    except ValidationError:
        return None, "state"


def match_option(item: dict, text: str) -> list[str]:
    low = text.lower().strip()
    found = []
    for o in item.get("options", []):
        if o["disabled"]:
            continue
        labels = [o["value"].lower(), o["en"].lower(), o["hi"]]
        if any(lab and (lab == low or lab in low or (len(low) > 3 and low in lab)) for lab in labels):
            found.append(o["value"])
    if item["key"] == "subtype" and not found:
        if re.search(r"plastic|polymer|packag|पैकेजिंग|प्लास्टिक|बोतल|bottle|pouch", low):
            found.append("plastic_packaging")
        elif re.search(r"not sure|don.?t know|no idea|pata nahi|पता नहीं|पक्का नहीं", low):
            found.append("unknown")
    if item["key"] == "sector" and not found and re.search(r"manufactur|factory|make|निर्माण|फ़ैक्टरी|फैक्ट्री", low):
        found.append("manufacturing")
    if item["key"] == "customer_sectors":
        for v, pat in (("food", r"food|dairy|snack|खाद्य"), ("pharma", r"pharma|medic|दवा"),
                       ("fmcg", r"fmcg|consumer|retail|एफ़एमसीजी")):
            if re.search(pat, low) and v not in found:
                found.append(v)
    return found


def _tidy_list_with_llm(key: str, text: str) -> list[str] | None:
    schema = {"type": "object", "properties": {"items": {"type": "array", "items": {"type": "string"}}},
              "required": ["items"]}
    what = {"products": "products the factory makes", "materials": "raw materials the factory buys",
            "main_suppliers": "supplier company names"}.get(key, "items")
    out = llm.extract_json(f"Extract the list of {what} from the owner's answer. Keep the owner's words. "
                           "Do not add items that are not in the text.", text, schema, timeout=12)
    if out and isinstance(out.get("items"), list):
        items = [str(i).strip()[:80] for i in out["items"] if str(i).strip()]
        # Only accept items that actually appear in what the owner wrote.
        items = [i for i in items if i.lower().split()[0] in text.lower()]
        return items or None
    return None


# --- Facts -----------------------------------------------------------------------------

def current_facts(db: Session) -> dict[str, m.Fact]:
    return {f.key: f for f in db.scalars(select(m.Fact).where(m.Fact.current.is_(True)))}


def save_fact(db: Session, key: str, value, confirmation: str, source: str = "conversation", unit: str | None = None):
    prev = db.scalar(select(m.Fact).where(m.Fact.key == key, m.Fact.current.is_(True)))
    version = 1
    if prev:
        prev.current = False
        version = prev.version + 1
    f = m.Fact(key=key, value=value, unit=unit, source_type=source, confirmation=confirmation,
               version=version, current=True)
    db.add(f)
    db.commit()
    return f


def records_status(db: Session) -> dict:
    present = {
        "inventory": db.scalar(select(m.StockItem.id).limit(1)) is not None,
        "suppliers": db.scalar(select(m.Supplier.id).limit(1)) is not None,
        "quotes": db.scalar(select(m.Quote.id).limit(1)) is not None,
        "bom": db.scalar(select(m.BomLine.id).limit(1)) is not None,
        "orders": db.scalar(select(m.CustomerOrder.id).limit(1)) is not None,
        "production_plan": db.scalar(select(m.ProductionPlan.id).limit(1)) is not None,
        "incoming": db.scalar(select(m.IncomingDelivery.id).limit(1)) is not None,
        "revenue": db.scalar(select(m.RevenueTransaction.id).limit(1)) is not None,
        "expenses": db.scalar(select(m.ExpenseRecord.id).limit(1)) is not None,
    }
    return present


def _fmt(template: str, facts: dict[str, m.Fact]) -> str:
    vals = {k: (f.value if isinstance(f.value, str) else "") for k, f in facts.items()}
    vals.setdefault("owner_name", "")
    vals.setdefault("business_name", "your business")
    return template.format_map(type("D", (dict,), {"__missing__": lambda s, k: ""})(vals)).replace("  ", " ")


def display_value(key: str, value, lang: str) -> str:
    item = next((i for i in CHECKLIST if i["key"] == key), None)
    if value is None:
        return ""
    if item and item.get("options") and isinstance(value, (str, list)):
        vals = value if isinstance(value, list) else [value]
        labels = []
        for v in vals:
            o = next((o for o in item["options"] if o["value"] == v), None)
            labels.append(o[lang] if o else str(v))
        return ", ".join(labels)
    if key == "location" and isinstance(value, dict):
        return ", ".join(p for p in (value.get("city"), value.get("state")) if p)
    if key == "cash_for_purchases" and isinstance(value, (int, float)):
        return inr(value, lang)
    if isinstance(value, list):
        return ", ".join(map(str, value))
    return str(value)


def state(db: Session, lang: str) -> dict:
    facts = current_facts(db)
    items = []
    for it in CHECKLIST:
        f = facts.get(it["key"])
        status = "missing" if not f else {"confirmed": "confirmed", "candidate": "awaiting_confirmation",
                                          "ambiguous": "ambiguous", "skipped": "skipped"}[f.confirmation]
        items.append({"key": it["key"], "required": it["required"], "status": status,
                      "value": f.value if f else None, "display": display_value(it["key"], f.value if f else None, lang)})
    recs = records_status(db)
    for cat in ["inventory", "suppliers", "quotes", "bom", "orders", "production_plan", "incoming", "revenue", "expenses"]:
        items.append({"key": f"records:{cat}", "required": cat in REQUIRED_RECORD_CATEGORIES,
                      "status": "confirmed" if recs[cat] else "missing", "value": None, "display": ""})

    pending = next((i for i in items if i["status"] == "awaiting_confirmation"), None)
    nxt = None
    if not pending:
        nxt = _next_item(items)
    req = [i for i in items if i["required"]]
    done = sum(1 for i in req if i["status"] == "confirmed")
    question = None
    if pending:
        question = None
    elif nxt == "records":
        question = {"key": "records", "kind": "files", "text": FILE_STEP["q"][lang]}
    elif nxt:
        it = next(i for i in CHECKLIST if i["key"] == nxt)
        f = facts.get(nxt)
        text = _fmt(it["q"][lang], facts)
        if f and f.confirmation == "ambiguous":
            if nxt == "location" and isinstance(f.value, dict) and f.value.get("city"):
                text = CLARIFY_STATE[lang].format(city=f.value["city"])
            else:
                text = CLARIFY[lang] + " " + text
        question = {"key": nxt, "kind": it["kind"], "text": text, "required": it["required"],
                    "multi": it.get("multi", False),
                    "options": [{"value": o["value"], "label": o[lang], "disabled": o["disabled"]} for o in it.get("options", [])],
                    "example": (it.get("examples") or {}).get(lang)}
    complete = nxt is None and not pending
    return {
        "items": items,
        "progress": {"done": done, "total": len(req)},
        "question": question,
        "pending_confirmation": pending and {
            "key": pending["key"], "value": pending["value"], "display": pending["display"],
        },
        "complete": complete,
        "done_text": _fmt(DONE_Q[lang], facts) if complete else None,
    }


def _next_item(items: list[dict]) -> str | None:
    """Deterministic rule (ONB-4): required missing/ambiguous first, in checklist order,
    then optional ones never asked, then the records step."""
    for i in items:
        if i["key"].startswith("records:"):
            continue
        if i["required"] and i["status"] in ("missing", "ambiguous"):
            return i["key"]
    for i in items:
        if not i["key"].startswith("records:") and not i["required"] and i["status"] in ("missing", "ambiguous"):
            return i["key"]
    if any(i["key"].startswith("records:") and i["required"] and i["status"] == "missing" for i in items):
        return "records"
    return None


def answer(db: Session, key: str, text: str | None, values: list[str] | None, lang: str) -> dict:
    item = next((i for i in CHECKLIST if i["key"] == key), None)
    if item is None:
        raise ValueError("unknown checklist item")
    shown = text if text else display_value(key, values if item.get("multi") else (values[0] if values else None), lang)
    db.add(m.ChatMessage(channel="onboarding", role="user", content=shown or "", meta={"key": key}))
    db.commit()

    value, ok = None, False
    kind = item["kind"]
    if kind == "text":
        value = _clean_name(text or "") if key == "owner_name" else (text or "").strip()[:160]
        ok = bool(value)
    elif kind in ("enum", "multi"):
        found = values or match_option(item, text or "")
        if kind == "enum":
            value = found[0] if len(found) == 1 else None
        else:
            value = found or None
        ok = value is not None
    elif kind == "list":
        if values:
            value = values
        else:
            value = _tidy_list_with_llm(key, text or "") or parse_list(text or "")
        ok = bool(value)
    elif kind == "location":
        prev = current_facts(db).get("location")
        combined = text or ""
        if prev and prev.confirmation == "ambiguous" and isinstance(prev.value, dict) and prev.value.get("city"):
            combined = f"{prev.value['city']}, {text}"
        loc, missing = parse_location(combined)
        if missing:
            save_fact(db, key, loc, "ambiguous")
            return state(db, lang)
        value, ok = loc, True
    elif kind == "money":
        n = parse_money(text or "")
        try:
            value = Money(amount=n).amount if n is not None else None
        except ValidationError:
            value = None
        ok = value is not None

    if not ok:
        save_fact(db, key, text, "ambiguous")
        return state(db, lang)
    save_fact(db, key, value, "candidate" if item["consequential"] else "confirmed",
              unit="INR" if kind == "money" else None)
    return state(db, lang)


def confirm(db: Session, key: str, accept: bool, lang: str) -> dict:
    f = current_facts(db).get(key)
    if f and f.confirmation == "candidate":
        if accept:
            f.confirmation = "confirmed"
        else:
            # Not saved as fact; the question comes back so the owner can correct it.
            f.current = False
        db.commit()
    return state(db, lang)


def skip(db: Session, key: str, lang: str) -> dict:
    item = next((i for i in CHECKLIST if i["key"] == key), None)
    if item and not item["required"]:
        save_fact(db, key, None, "skipped")
    elif item and item["required"]:
        # Required items can be skipped for now (ONB-9); they come back later.
        save_fact(db, key, None, "skipped")
    return state(db, lang)


def reopen(db: Session, key: str) -> None:
    """Owner wants to answer a skipped or confirmed item again."""
    f = current_facts(db).get(key)
    if f:
        f.current = False
        db.commit()
