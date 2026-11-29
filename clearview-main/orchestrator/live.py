"""Live external signals for the shared feed: Open-Meteo weather + Indian business RSS.

Privacy: everything here is the SAME for every business. Weather is fetched for a
fixed list of industrial hubs (not for any customer's sites), and the same headlines
are read for everyone. Matching to a business happens on the owner's computer.

Verification is rule-based (SIG-4, SIG-5):
* weather: a numeric forecast from Open-Meteo's national weather models, judged
  against IMD's rainfall categories -> status "forecast";
* news: a headline reported by 2+ different publishers -> "corroborated"; an official
  feed (marked `official`) -> "confirmed"; a single publisher -> "unverified"
  (shown on the News page, never used for alerts).
Only headlines and links are kept, never article text.
"""
from __future__ import annotations

import hashlib
import os
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import feedparser
import httpx

UA = "ClearView-hackathon/1.0 (+https://github.com)"
REFRESH_MIN = float(os.environ.get("LIVE_REFRESH_MINUTES", "15"))
ENABLED = os.environ.get("LIVE_SIGNALS", "true").lower() in ("1", "true", "yes")
TIMEOUT = 8.0

# Industrial hubs where Indian manufacturers commonly buy, make or ship. Same for everyone.
HUBS = [
    {"id": "surat", "city": "Surat", "state": "Gujarat", "aliases": ["Surat", "Hazira"], "lat": 21.17, "lon": 72.83},
    {"id": "ahmedabad", "city": "Ahmedabad", "state": "Gujarat", "aliases": ["Ahmedabad"], "lat": 23.02, "lon": 72.57},
    {"id": "vadodara", "city": "Vadodara", "state": "Gujarat", "aliases": ["Vadodara", "Baroda"], "lat": 22.31, "lon": 73.18},
    {"id": "jamnagar", "city": "Jamnagar", "state": "Gujarat", "aliases": ["Jamnagar"], "lat": 22.47, "lon": 70.06},
    {"id": "mumbai", "city": "Mumbai", "state": "Maharashtra", "aliases": ["Mumbai", "Navi Mumbai", "Nhava Sheva"], "lat": 19.08, "lon": 72.88},
    {"id": "pune", "city": "Pune", "state": "Maharashtra", "aliases": ["Pune"], "lat": 18.52, "lon": 73.86},
    {"id": "nagpur", "city": "Nagpur", "state": "Maharashtra", "aliases": ["Nagpur"], "lat": 21.15, "lon": 79.09},
    {"id": "delhi", "city": "Delhi NCR", "state": "Delhi", "aliases": ["Delhi", "Gurugram", "Noida"], "lat": 28.61, "lon": 77.21},
    {"id": "kolkata", "city": "Kolkata", "state": "West Bengal", "aliases": ["Kolkata"], "lat": 22.57, "lon": 88.36},
    {"id": "haldia", "city": "Haldia", "state": "West Bengal", "aliases": ["Haldia"], "lat": 22.03, "lon": 88.06},
    {"id": "cuttack", "city": "Cuttack", "state": "Odisha", "aliases": ["Cuttack"], "lat": 20.46, "lon": 85.88},
    {"id": "bhubaneswar", "city": "Bhubaneswar", "state": "Odisha", "aliases": ["Bhubaneswar"], "lat": 20.30, "lon": 85.82},
    {"id": "paradeep", "city": "Paradeep", "state": "Odisha", "aliases": ["Paradeep", "Paradip"], "lat": 20.32, "lon": 86.61},
    {"id": "vizag", "city": "Visakhapatnam", "state": "Andhra Pradesh", "aliases": ["Visakhapatnam", "Vizag"], "lat": 17.69, "lon": 83.22},
    {"id": "chennai", "city": "Chennai", "state": "Tamil Nadu", "aliases": ["Chennai"], "lat": 13.08, "lon": 80.27},
    {"id": "kochi", "city": "Kochi", "state": "Kerala", "aliases": ["Kochi", "Cochin"], "lat": 9.93, "lon": 76.27},
]

FEEDS = [
    # Feeds that allow automated readers. PIB and Business Standard block non-browser clients,
    # so they are left out rather than worked around.
    {"name": "The Hindu BusinessLine (Economy)", "url": "https://www.thehindubusinessline.com/economy/feeder/default.rss"},
    {"name": "The Hindu BusinessLine (Logistics)", "url": "https://www.thehindubusinessline.com/economy/logistics/feeder/default.rss"},
    {"name": "The Hindu BusinessLine (Commodities)", "url": "https://www.thehindubusinessline.com/markets/commodities/feeder/default.rss"},
    {"name": "The Hindu (Industry)", "url": "https://www.thehindu.com/business/Industry/feeder/default.rss"},
    {"name": "The Hindu (Economy)", "url": "https://www.thehindu.com/business/Economy/feeder/default.rss"},
    {"name": "Economic Times (Industry)", "url": "https://economictimes.indiatimes.com/industry/rssfeeds/13352306.cms"},
    {"name": "Economic Times (Economy)", "url": "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms"},
    {"name": "Mint (Industry)", "url": "https://www.livemint.com/rss/industry"},
    {"name": "Mint (Economy)", "url": "https://www.livemint.com/rss/economy"},
]

# IMD 24-hour rainfall categories (mm) and the freight delay we assume for each (an assumption, labelled).
RAIN_LEVELS = [(204.5, "extremely_heavy_rain", 4, 7), (115.6, "very_heavy_rain", 2, 4), (64.5, "heavy_rain", 1, 2)]
GUST_KMH = 62.0   # gale-force gusts
HEAT_C = 45.0     # heat-wave level maximum temperature

TAGS = {
    "materials": {
        "HDPE": r"\bhdpe\b|high[- ]density polyethylene", "LDPE": r"\bl?ldpe\b|low[- ]density polyethylene",
        "PP": r"polypropylene", "POLYETHYLENE": r"polyethylene|\bpe\b resin",
        "PLASTICS": r"plastic|polymer|resin|petrochemical|naphtha", "CRUDE": r"crude oil|brent|opec",
    },
    "topics": {
        "weather": r"cyclone|flood|heavy rain|monsoon|heatwave|heat wave|storm|imd\b",
        "logistics": r"\bports?\b|freight|shipping|container|truckers?|transport strike|logistics|red sea|railway",
        "policy": r"\bgst\b|tariff|customs duty|import duty|anti-dumping|\bbis\b|quality control order|\bepr\b|"
                  r"plastic waste|ban on|notification|repo rate|\brbi\b",
        "price": r"price hike|prices? (rise|rose|up|increase|surge|jump)|costlier|rate hike|inflation",
        "msme": r"\bmsme|small business|manufactur|packaging|fmcg|pharma",
    },
}
STOP = set("this that with from have been will their they into after over more than says said year years india indian "
           "about amid also could would should what when where which while news report reports today".split())


class LiveState:
    def __init__(self):
        self.lock = threading.Lock()
        self.weather: dict = {"ok": False, "hubs": [], "fetched_at": None, "error": "not fetched yet"}
        self.news: list[dict] = []
        self.sources: list[dict] = []
        self.fetched_at = 0.0


STATE = LiveState()


# --- Weather -------------------------------------------------------------------------

def fetch_weather(client: httpx.Client) -> dict:
    params = {
        "latitude": ",".join(str(h["lat"]) for h in HUBS), "longitude": ",".join(str(h["lon"]) for h in HUBS),
        "daily": "precipitation_sum,wind_gusts_10m_max,temperature_2m_max,weather_code",
        "timezone": "Asia/Kolkata", "forecast_days": 4,
    }
    r = client.get("https://api.open-meteo.com/v1/forecast", params=params, timeout=TIMEOUT)
    r.raise_for_status()
    data = r.json()
    data = data if isinstance(data, list) else [data]
    return parse_weather(data)


def parse_weather(data: list[dict]) -> dict:
    hubs = []
    for h, d in zip(HUBS, data):
        daily = d.get("daily", {})
        days = []
        for i, day in enumerate(daily.get("time", [])):
            rain = (daily.get("precipitation_sum") or [None] * 9)[i]
            gust = (daily.get("wind_gusts_10m_max") or [None] * 9)[i]
            tmax = (daily.get("temperature_2m_max") or [None] * 9)[i]
            days.append({"date": day, "rain_mm": rain, "gust_kmh": gust, "tmax_c": tmax, "level": level(rain, gust, tmax)})
        hubs.append({"id": h["id"], "city": h["city"], "state": h["state"], "aliases": h["aliases"], "days": days})
    return {"ok": True, "hubs": hubs, "fetched_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "source": "Open-Meteo forecast (national weather models)", "error": None}


def level(rain, gust, tmax) -> str:
    for mm, name, _, _ in RAIN_LEVELS:
        if rain is not None and rain >= mm:
            return name
    if gust is not None and gust >= GUST_KMH:
        return "gale"
    if tmax is not None and tmax >= HEAT_C:
        return "heat_wave"
    return "normal"


def weather_events(weather: dict) -> list[dict]:
    """One feed item per hub with a severe day in the next three days."""
    out = []
    for h in weather.get("hubs", []):
        bad = [d for d in h["days"] if d["level"] != "normal"]
        if not bad:
            continue
        worst = bad[0]
        rain_rule = next((r for r in RAIN_LEVELS if r[1] == worst["level"]), None)
        if rain_rule:
            effect = {"kind": "logistics_delay", "min_days": rain_rule[2], "max_days": rain_rule[3]}
            what = f"{worst['level'].replace('_', ' ').capitalize()} forecast in {h['city']} ({worst['rain_mm']:.0f} mm on {worst['date']})"
        elif worst["level"] == "gale":
            effect = {"kind": "logistics_delay", "min_days": 1, "max_days": 2}
            what = f"Gale-force winds forecast in {h['city']} (gusts {worst['gust_kmh']:.0f} km/h on {worst['date']})"
        else:
            effect = {"kind": "weather_notice"}
            what = f"Heat-wave temperatures forecast in {h['city']} ({worst['tmax_c']:.0f}°C on {worst['date']})"
        out.append({
            "event_id": f"LIVE-WX-{h['id']}-{worst['date']}",
            "event_type": "weather",
            "title": what,
            "summary": (f"Open-Meteo forecast for {h['city']}, {h['state']}. Days at or above the warning level: "
                        + ", ".join(f"{d['date']} ({d['level'].replace('_', ' ')})" for d in bad)
                        + ". Freight delay range is ClearView's assumption for this rainfall category."),
            "affected_materials": [], "sectors": ["logistics"], "geography": h["aliases"],
            "event_date": weather.get("fetched_at", "")[:10], "effective_date": worst["date"],
            "sources": [{"name": "Open-Meteo forecast", "url": "https://open-meteo.com/", "kind": "primary",
                         "retrieved_at": weather.get("fetched_at")}],
            "verification_status": "forecast", "confidence": {"verification": "high", "effect": "low"},
            "retrieval_hints": [f"suppliers in {h['city']}", f"deliveries from {h['state']}"],
            "expected_effect": effect, "routable": True, "history_only": False, "synthetic": False, "live": True,
        })
    return out


# --- News ----------------------------------------------------------------------------

def fetch_feed(client: httpx.Client, feed: dict) -> tuple[dict, list[dict]]:
    started = time.time()
    try:
        r = client.get(feed["url"], timeout=TIMEOUT, follow_redirects=True,
                       headers={"User-Agent": UA, "Accept": "application/rss+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5",
                                "Accept-Language": "en-IN,en;q=0.8"})
        r.raise_for_status()
        items = parse_feed(r.content, feed)
        return {"name": feed["name"], "kind": "rss", "ok": True, "items": len(items),
                "ms": int((time.time() - started) * 1000), "error": None}, items
    except Exception as exc:  # noqa: BLE001 - one bad feed never stops the others
        return {"name": feed["name"], "kind": "rss", "ok": False, "items": 0, "error": str(exc)[:160]}, []


def parse_feed(content: bytes, feed: dict, max_age_hours: int = 72) -> list[dict]:
    parsed = feedparser.parse(content)
    cutoff = datetime.now(timezone.utc) - timedelta(hours=max_age_hours)
    out = []
    for e in parsed.entries[:80]:
        title = re.sub(r"\s+", " ", (e.get("title") or "")).strip()
        if not title:
            continue
        published = None
        if e.get("published_parsed"):
            published = datetime(*e.published_parsed[:6], tzinfo=timezone.utc)
            if published < cutoff:
                continue
        tags = tag_text(title + " " + re.sub("<[^>]+>", " ", e.get("summary", ""))[:400])
        if not (tags["materials"] or tags["topics"]):
            continue
        out.append({"title": title[:240], "link": e.get("link"), "outlet": feed["name"],
                    "official": bool(feed.get("official")), "published": published.isoformat() if published else None,
                    **tags})
    return out


def tag_text(text: str) -> dict:
    low = text.lower()
    mats = [k for k, pat in TAGS["materials"].items() if re.search(pat, low)]
    topics = [k for k, pat in TAGS["topics"].items() if re.search(pat, low)]
    places = sorted({a for h in HUBS for a in h["aliases"] + [h["state"]] if re.search(rf"\b{re.escape(a.lower())}\b", low)})
    # "msme/manufacturing" alone is too broad to keep as a signal.
    if topics == ["msme"] and not mats:
        topics = []
    return {"materials": mats, "topics": topics, "places": places}


def _words(title: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", title.lower()) if len(w) >= 4 and w not in STOP}


def corroborate(items: list[dict]) -> list[dict]:
    """Group headlines about the same story; status from how many different outlets carry it."""
    clusters: list[list[dict]] = []
    for it in items:
        w = _words(it["title"])
        for c in clusters:
            cw = _words(c[0]["title"])
            if w and cw and len(w & cw) / len(w | cw) >= 0.3:
                c.append(it)
                break
        else:
            clusters.append([it])
    out = []
    for c in clusters:
        outlets = sorted({x["outlet"] for x in c})
        publishers = {x["outlet"].split(" (")[0] for x in c}  # two sections of one paper are one source
        lead = next((x for x in c if x["official"]), c[0])
        if any(x["official"] for x in c):
            status = "confirmed"
        elif len(publishers) >= 2:
            status = "corroborated"
        else:
            status = "unverified"
        nid = "LIVE-NEWS-" + hashlib.sha1(lead["title"].lower().encode()).hexdigest()[:10]
        out.append({
            "id": nid, "title": lead["title"], "link": lead["link"], "outlet": lead["outlet"], "published": lead["published"],
            "materials": sorted({m for x in c for m in x["materials"]}), "topics": sorted({t for x in c for t in x["topics"]}),
            "places": sorted({p for x in c for p in x["places"]}), "outlets": outlets, "status": status,
            "reports": [{"outlet": x["outlet"], "title": x["title"], "link": x["link"]} for x in c],
        })
    order = {"confirmed": 0, "corroborated": 1, "unverified": 2}
    out.sort(key=lambda x: (order[x["status"]], x["published"] or ""), reverse=False)
    return out[:60]


def news_events(news: list[dict]) -> list[dict]:
    """Corroborated or official headlines with a material or topic tag become notice items in the feed.
    No quantified effect is claimed, so they inform but never raise a stock-out alert."""
    out = []
    for n in news:
        if n["status"] == "unverified":
            continue
        out.append({
            "event_id": n["id"], "event_type": "policy" if "policy" in n["topics"] else "news",
            "title": n["title"], "summary": f"Reported by {', '.join(n['outlets'])}. Headline only; open the source to read more.",
            "affected_materials": [m for m in n["materials"] if m not in ("PLASTICS", "CRUDE")],
            "sectors": (["plastic packaging", "plastics"] if "PLASTICS" in n["materials"] else []) + n["topics"],
            "geography": n["places"],
            "event_date": (n["published"] or "")[:10], "effective_date": (n["published"] or "")[:10],
            "sources": [{"name": r["outlet"], "url": r["link"], "kind": "primary" if r["outlet"] == "Press Information Bureau" else "independent"}
                        for r in n["reports"]],
            "verification_status": n["status"], "confidence": {"verification": "medium", "effect": "unknown"},
            "retrieval_hints": [], "expected_effect": {"kind": "news_notice"},
            "routable": True, "history_only": False, "synthetic": False, "live": True,
        })
    return out


# --- Refresh -------------------------------------------------------------------------

def refresh(force: bool = False) -> None:
    if not ENABLED:
        return
    with STATE.lock:
        if not force and time.time() - STATE.fetched_at < REFRESH_MIN * 60:
            return
        sources, all_items = [], []
        with httpx.Client(headers={"User-Agent": UA}) as client:
            try:
                weather = fetch_weather(client)
                sources.append({"name": "Open-Meteo weather", "kind": "weather", "ok": True,
                                "items": len(weather["hubs"]), "error": None})
            except Exception as exc:  # noqa: BLE001
                weather = {**STATE.weather, "ok": False, "error": str(exc)[:160]}
                sources.append({"name": "Open-Meteo weather", "kind": "weather", "ok": False, "items": 0, "error": str(exc)[:160]})
            with ThreadPoolExecutor(max_workers=6) as pool:
                for status, items in pool.map(lambda f: fetch_feed(client, f), FEEDS):
                    sources.append(status)
                    all_items += items
        STATE.weather = weather if weather.get("hubs") else STATE.weather
        if all_items:
            STATE.news = corroborate(all_items)
        stamp = datetime.now(timezone.utc).isoformat(timespec="seconds")
        STATE.sources = [{**s, "checked_at": stamp} for s in sources]
        STATE.fetched_at = time.time()


def snapshot() -> dict:
    refresh()
    return {"weather": STATE.weather, "news": STATE.news, "sources": STATE.sources, "enabled": ENABLED}


def feed_items() -> list[dict]:
    snap = snapshot()
    return weather_events(snap["weather"]) + news_events(snap["news"])
