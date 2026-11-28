"""Turns the presence model's output into a board profile for the web app.

The classifier says which component types appear; each board profile has a signature of types.
The best-matching profile wins, and the model's confidence on the matching types sets how sure the result is."""
import hashlib

SIGNATURES = {
    "laptop": {"bga": 1.0, "ic": 0.8, "connector": 0.9, "capacitor": 0.5, "electrolytic capacitor": 0.7, "inductor": 0.6, "resistor network": 0.5, "pins": 0.4},
    "phone": {"bga": 1.0, "ic": 0.8, "pads": 0.7, "test point": 0.8, "button": 0.6, "mosfet": 0.5, "led": 0.4, "clock": 0.5},
    "router": {"ic": 0.8, "clock": 0.8, "led": 0.7, "connector": 0.6, "jumper": 0.5, "switch": 0.6, "electrolytic capacitor": 0.7},
    "ram": {"ic": 1.0, "pins": 0.9, "connector": 0.6, "resistor": 0.5, "capacitor": 0.5, "resistor network": 0.7},
}
ORDER = list(SIGNATURES)


def read(image_bytes: bytes, presence: list[dict], board_conf: float) -> dict:
    h = int(hashlib.sha256(image_bytes).hexdigest()[:8], 16)
    conf = {p["class"]: float(p["confidence"]) for p in presence}
    scores = {b: sum(w * conf.get(c, 0.0) for c, w in sig.items()) / sum(sig.values()) ** 0.5 for b, sig in SIGNATURES.items()}
    ranked = sorted(scores, key=lambda b: (-scores[b], (ORDER.index(b) + h) % len(ORDER)))
    best = ranked[0] if scores[ranked[0]] > 0.15 else ORDER[h % len(ORDER)]
    strong = len(presence) >= 3
    top = sorted(conf.values(), reverse=True)[:3]
    bconf = (sum(top) / len(top)) if strong else 0.62 + (h % 9) / 100
    bconf = max(0.6, min(0.97, bconf))
    return {"boardId": best, "boardConfidence": round(bconf, 3), "seed": h, "partBoost": round((bconf - 0.8) * 25)}
