"""Single-admin passcode auth (ADM-1 to ADM-7, SEC-1)."""
from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models as m
from .config import settings
from .db import get_db

ITERATIONS = 200_000


def hash_passcode(passcode: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", passcode.encode(), bytes.fromhex(salt), ITERATIONS).hex()


def new_salt() -> str:
    return secrets.token_hex(16)


def verify(admin: m.Admin, passcode: str) -> bool:
    return hmac.compare_digest(admin.passcode_hash, hash_passcode(passcode, admin.salt))


def get_admin(db: Session) -> m.Admin | None:
    return db.scalar(select(m.Admin))


def create_session(db: Session) -> str:
    token = secrets.token_urlsafe(32)
    db.add(m.SessionToken(token=token))
    db.commit()
    return token


def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def require_admin(authorization: str | None = Header(default=None), db: Session = Depends(get_db)) -> m.Admin:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, detail={"code": "signin_required"})
    token = authorization.removeprefix("Bearer ").strip()
    s = db.get(m.SessionToken, token)
    now = datetime.now(timezone.utc)
    if s is None:
        raise HTTPException(401, detail={"code": "signin_required"})
    if now - _aware(s.last_seen) > timedelta(minutes=settings.session_minutes):
        db.delete(s)
        db.commit()
        raise HTTPException(401, detail={"code": "session_expired"})
    s.last_seen = now
    db.commit()
    admin = get_admin(db)
    if admin is None:
        raise HTTPException(401, detail={"code": "signin_required"})
    return admin
