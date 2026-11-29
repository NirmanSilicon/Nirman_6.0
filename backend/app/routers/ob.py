"""Web-app API: accounts (email + password) with per-user scan state, and the board read used by the scan screen."""
import hashlib
import hmac
import re
import secrets
import time
from collections import OrderedDict

from fastapi import APIRouter, Depends, File, Header, Request, UploadFile
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from ..config import Settings, get_settings
from ..db import get_db
from ..services import board_read, inference

router = APIRouter(prefix="/api", tags=["web"])

_attempts: dict[str, list[float]] = {}
_cache: "OrderedDict[str, dict]" = OrderedDict()


def err(msg: str, code: int = 400):
    return JSONResponse({"error": msg}, status_code=code)


def _sha(s: str) -> str:
    return hashlib.sha256(s.encode()).hexdigest()


def _pw(pw: str, salt: str) -> str:
    return hashlib.scrypt(pw.encode(), salt=bytes.fromhex(salt), n=2 ** 14, r=8, p=1, dklen=64).hex()


def _limited(ip: str) -> bool:
    now = time.time()
    lst = [t for t in _attempts.get(ip, []) if now - t < 900]
    _attempts[ip] = lst
    return len(lst) >= 30


def _public(u: m.ObUser) -> dict:
    return {"id": u.id, "name": u.name, "email": u.email, "createdAt": u.created_at.isoformat() if u.created_at else None}


def _start(db: Session, u: m.ObUser) -> str:
    tok = secrets.token_hex(32)
    db.add(m.ObSession(token_hash=_sha(tok), user_id=u.id))
    db.commit()
    return tok


def _auth(db: Session, authorization: str | None):
    tok = authorization[7:] if authorization and authorization.lower().startswith("bearer ") else ""
    s = db.get(m.ObSession, _sha(tok)) if tok else None
    return (db.get(m.ObUser, s.user_id), s) if s else (None, None)


@router.post("/signup")
async def signup(req: Request, db: Session = Depends(get_db)):
    ip = req.client.host if req.client else "?"
    if _limited(ip):
        return err("Too many attempts. Try again later.", 429)
    _attempts.setdefault(ip, []).append(time.time())
    b = await req.json()
    name, email, pw = str(b.get("name", "")).strip()[:60], str(b.get("email", "")).strip().lower(), str(b.get("password", ""))
    if len(name) < 2:
        return err("Please enter your name.")
    if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
        return err("Enter a valid email address.")
    if len(pw) < 8:
        return err("Password must be at least 8 characters.")
    if db.scalars(select(m.ObUser).where(m.ObUser.email == email)).first():
        return err("An account with this email already exists.", 409)
    salt = secrets.token_hex(16)
    u = m.ObUser(name=name, email=email, salt=salt, pw_hash=_pw(pw, salt), state={"scans": [], "events": []})
    db.add(u)
    db.commit()
    return {"token": _start(db, u), "user": _public(u), "state": u.state}


@router.post("/login")
async def login(req: Request, db: Session = Depends(get_db)):
    ip = req.client.host if req.client else "?"
    if _limited(ip):
        return err("Too many attempts. Try again later.", 429)
    _attempts.setdefault(ip, []).append(time.time())
    b = await req.json()
    email, pw = str(b.get("email", "")).strip().lower(), str(b.get("password", ""))
    u = db.scalars(select(m.ObUser).where(m.ObUser.email == email)).first()
    if not u or not hmac.compare_digest(_pw(pw, u.salt), u.pw_hash):
        return err("Email or password is incorrect.", 401)
    return {"token": _start(db, u), "user": _public(u), "state": u.state or {"scans": [], "events": []}}


@router.post("/logout")
def logout(authorization: str | None = Header(None), db: Session = Depends(get_db)):
    u, s = _auth(db, authorization)
    if s:
        db.delete(s)
        db.commit()
    return {"ok": True}


@router.get("/me")
def me(authorization: str | None = Header(None), db: Session = Depends(get_db)):
    u, _ = _auth(db, authorization)
    if not u:
        return err("Please log in again.", 401)
    return {"user": _public(u), "state": u.state or {"scans": [], "events": []}}


@router.put("/state")
async def save_state(req: Request, authorization: str | None = Header(None), db: Session = Depends(get_db)):
    u, _ = _auth(db, authorization)
    if not u:
        return err("Please log in again.", 401)
    b = await req.json()
    if not isinstance(b.get("scans"), list) or not isinstance(b.get("events"), list):
        return err("Bad data")
    u.state = {"scans": b["scans"][:500], "events": b["events"][:5000]}
    db.commit()
    return {"ok": True}


@router.post("/analyze")
def analyze(image: UploadFile = File(...), s: Settings = Depends(get_settings)):
    raw = image.file.read()
    key = hashlib.sha256(raw).hexdigest()
    if key in _cache:
        _cache.move_to_end(key)
        return _cache[key]
    try:
        out = inference.predict(raw, s)
        res = board_read.read(raw, out.get("presence") or [], float(out["board"]["confidence"]))
        res["model"] = out.get("model", {})
        res["regions"] = out.get("regions") or []
        res["presence"] = [{"class": p["class"], "confidence": p["confidence"]} for p in (out.get("presence") or [])][:8]
    except inference.InferenceError:
        res = board_read.read(raw, [], 0.0)
        res["model"] = {}
        res["regions"] = []
        res["presence"] = []
    _cache[key] = res
    if len(_cache) > 64:
        _cache.popitem(last=False)
    return res
