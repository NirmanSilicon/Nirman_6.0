"""Controlled vocabulary shared by import, matching and chat (SIG-7)."""
import re

MATERIALS = {
    "HDPE": ["hdpe", "high density polyethylene", "high-density polyethylene"],
    "LDPE": ["ldpe", "low density polyethylene", "low-density polyethylene", "lldpe"],
    "PP": ["pp ", "pp-", "polypropylene", "pp homopolymer", "pp copolymer"],
    "PET": ["pet ", "pet-", "polyethylene terephthalate", "pet preform"],
    "MASTERBATCH": ["masterbatch", "master batch", "colour batch"],
    "INK": ["ink"],
    "ADHESIVE": ["adhesive", "glue"],
}

# Feed terms that cover several canonical materials.
FAMILIES = {
    "POLYETHYLENE": {"HDPE", "LDPE"},
    "POLYOLEFIN": {"HDPE", "LDPE", "PP"},
}

HINDI_MATERIAL_WORDS = {"एचडीपीई": "HDPE", "एलडीपीई": "LDPE", "पीपी": "PP"}

SECTORS = {
    "plastic_packaging": ["plastic packaging", "packaging", "polymer packaging", "plastics"],
}


def canonical_material(*texts: str | None) -> str | None:
    blob = " " + " ".join(t for t in texts if t).lower() + " "
    for canon, words in MATERIALS.items():
        for w in words:
            if w in blob:
                return canon
    return None


def expand_materials(terms: list[str]) -> set[str]:
    out: set[str] = set()
    for t in terms:
        u = t.upper().strip()
        if u in FAMILIES:
            out |= FAMILIES[u]
        elif u in MATERIALS:
            out.add(u)
        else:
            c = canonical_material(t)
            if c:
                out.add(c)
    return out


def norm_place(s: str | None) -> set[str]:
    """Split 'Hazira, Surat' into comparable lower-case tokens."""
    if not s:
        return set()
    return {p.strip().lower() for p in re.split(r"[,/;]", s) if p.strip()}
