"""Local SQLite + bcrypt authentication, lockout, role enforcement, and per-user persistence for MineAudit AI."""
from __future__ import annotations

import json
import os
import re
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Iterator

import bcrypt
import streamlit as st


ROOT_DIR = Path(__file__).resolve().parents[1]
DEFAULT_USERS_DB = ROOT_DIR / "users.db"

ROLES = ("Regulator", "Mine Operator", "Viewer")
LOCKOUT_MAX_ATTEMPTS = 5
LOCKOUT_MINUTES = 5
INACTIVITY_TIMEOUT_SEC = 30 * 60

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+(\.[A-Za-z]{2,})?$")
# Note: demo accounts use regulator@demo, operator@demo, viewer@demo which have local domain without dot;
# standard user sign-up requires a valid email with a domain dot (e.g. name@org.in).
SIGNUP_EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")

DEFAULT_ACCOUNTS = [
    ("Arjun Patnaik", "arjun.patnaik@odishamineaudit.in", "Odisha Directorate of Mines (DMG)", "Regulator", "Odisha@Reg2026"),
    ("Satyajit Mohanty", "satyajit.mohanty@odishamineaudit.in", "Keonjhar Mining Operations", "Mine Operator", "Odisha@Opr2026"),
    ("Ananya Tripathy", "ananya.tripathy@odishamineaudit.in", "Odisha Citizen Audit Portal", "Viewer", "Odisha@View2026"),
]


def default_accounts_enabled() -> bool:
    return os.getenv("DISABLE_DEFAULT_ACCOUNTS", "false").lower() not in ("1", "true", "yes", "on")


@contextmanager
def _db(db_path: Path | None = None) -> Iterator[sqlite3.Connection]:
    target = db_path or Path(os.getenv("MINEAUDIT_USERS_DB", str(DEFAULT_USERS_DB)))
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_auth_db(db_path: Path | None = None) -> None:
    with _db(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                organisation TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('Regulator', 'Mine Operator', 'Viewer')),
                password_hash TEXT NOT NULL,
                is_demo INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                last_login TEXT
            );

            CREATE TABLE IF NOT EXISTS login_attempts (
                email TEXT PRIMARY KEY,
                failed_count INTEGER NOT NULL DEFAULT 0,
                locked_until TEXT
            );

            CREATE TABLE IF NOT EXISTS user_mines (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                mine_id TEXT NOT NULL,
                mine_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                UNIQUE(user_id, mine_id)
            );

            CREATE TABLE IF NOT EXISTS user_audits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                mine_id TEXT NOT NULL,
                mine_name TEXT NOT NULL,
                district TEXT NOT NULL,
                mineral TEXT NOT NULL,
                verdict TEXT NOT NULL,
                extracted_tonnes REAL NOT NULL,
                remaining_pct REAL NOT NULL,
                veg_lost_ha REAL NOT NULL,
                trees_to_replant INTEGER NOT NULL,
                is_demo INTEGER NOT NULL DEFAULT 0,
                audited_at TEXT NOT NULL,
                UNIQUE(user_id, mine_id)
            );

            CREATE TABLE IF NOT EXISTS dispatched_notices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                notice_ref TEXT NOT NULL UNIQUE,
                mine_id TEXT NOT NULL,
                mine_name TEXT NOT NULL,
                district TEXT NOT NULL,
                operator_name TEXT NOT NULL,
                recipient_email TEXT NOT NULL,
                directive_type TEXT NOT NULL,
                severity TEXT NOT NULL,
                alert_summary TEXT NOT NULL,
                remarks TEXT NOT NULL,
                deadline_date TEXT NOT NULL,
                sender_name TEXT NOT NULL,
                sender_role TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Sent',
                operator_response TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )

        if default_accounts_enabled():
            now = datetime.now(timezone.utc).isoformat()
            for full_name, email, org, role, pw in DEFAULT_ACCOUNTS:
                exists = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
                if not exists:
                    pw_hash = hash_password(pw)
                    conn.execute(
                        """
                        INSERT INTO users (full_name, email, organisation, role, password_hash, is_demo, created_at)
                        VALUES (?, ?, ?, ?, ?, 0, ?)
                        """,
                        (full_name, email, org, role, pw_hash, now),
                    )


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except Exception:
        return False


def password_strength_hint(password: str) -> tuple[bool, str]:
    if len(password) < 8:
        return False, "Weak: must be at least 8 characters."
    score = sum(
        [
            any(c.islower() for c in password),
            any(c.isupper() for c in password),
            any(c.isdigit() for c in password),
            any(not c.isalnum() for c in password),
        ]
    )
    if score >= 3 and len(password) >= 10:
        return True, "Strong password."
    if score >= 2:
        return True, "Moderate password (add uppercase, digits, or symbols to strengthen)."
    return True, "Acceptable length (consider mixing letters, numbers, and symbols)."


def register_user(
    full_name: str,
    email: str,
    organisation: str,
    role: str,
    password: str,
    confirm_password: str,
    db_path: Path | None = None,
) -> dict[str, Any]:
    init_auth_db(db_path)
    clean_email = email.strip().lower()
    if not full_name.strip():
        raise ValueError("Full name is required.")
    if not SIGNUP_EMAIL_RE.match(clean_email):
        raise ValueError("Please enter a valid email address (e.g. name@organisation.in).")
    if role not in ROLES:
        raise ValueError("Invalid role selected.")
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if password != confirm_password:
        raise ValueError("Passwords do not match.")

    pw_hash = hash_password(password)
    now = datetime.now(timezone.utc).isoformat()
    with _db(db_path) as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (clean_email,)).fetchone()
        if existing:
            raise ValueError("An account with this email already exists.")
        cur = conn.execute(
            """
            INSERT INTO users (full_name, email, organisation, role, password_hash, is_demo, created_at)
            VALUES (?, ?, ?, ?, ?, 0, ?)
            """,
            (full_name.strip(), clean_email, organisation.strip() or "Independent", role, pw_hash, now),
        )
        row = conn.execute(
            "SELECT id, full_name, email, organisation, role, is_demo, created_at, last_login FROM users WHERE id = ?",
            (cur.lastrowid,),
        ).fetchone()
        return dict(row)


def authenticate_user(
    email: str,
    password: str,
    db_path: Path | None = None,
    now_dt: datetime | None = None,
) -> dict[str, Any]:
    """Verify credentials with 5-attempt / 5-minute lockout and generic error message."""
    init_auth_db(db_path)
    clean_email = email.strip().lower()
    now = now_dt or datetime.now(timezone.utc)

    with _db(db_path) as conn:
        attempt = conn.execute(
            "SELECT failed_count, locked_until FROM login_attempts WHERE email = ?",
            (clean_email,),
        ).fetchone()

        if attempt and attempt["locked_until"]:
            locked_until = datetime.fromisoformat(attempt["locked_until"])
            if now < locked_until:
                rem_sec = int((locked_until - now).total_seconds())
                mins, secs = divmod(max(1, rem_sec), 60)
                raise ValueError(
                    f"Account temporarily locked due to repeated failed attempts. Try again in {mins}m {secs:02d}s."
                )
            else:
                conn.execute(
                    "UPDATE login_attempts SET failed_count = 0, locked_until = NULL WHERE email = ?",
                    (clean_email,),
                )

        user_row = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()
        if not user_row or not verify_password(password, user_row["password_hash"]):
            prev_count = int(attempt["failed_count"]) if attempt and not (attempt["locked_until"] and now >= datetime.fromisoformat(attempt["locked_until"])) else 0
            new_count = prev_count + 1
            locked_str = None
            if new_count >= LOCKOUT_MAX_ATTEMPTS:
                locked_str = (now + timedelta(minutes=LOCKOUT_MINUTES)).isoformat()
            conn.execute(
                """
                INSERT INTO login_attempts (email, failed_count, locked_until)
                VALUES (?, ?, ?)
                ON CONFLICT(email) DO UPDATE SET
                    failed_count = excluded.failed_count,
                    locked_until = excluded.locked_until
                """,
                (clean_email, new_count, locked_str),
            )
            conn.commit()
            if locked_str:
                raise ValueError(
                    f"Too many failed login attempts. Login locked for {LOCKOUT_MINUTES} minutes."
                )
            raise ValueError("Invalid email or password.")

        # Success: clear lockout & record last_login
        conn.execute("DELETE FROM login_attempts WHERE email = ?", (clean_email,))
        conn.execute("UPDATE users SET last_login = ? WHERE id = ?", (now.isoformat(), user_row["id"]))
        return {
            "id": user_row["id"],
            "full_name": user_row["full_name"],
            "email": user_row["email"],
            "organisation": user_row["organisation"],
            "role": user_row["role"],
            "is_demo": bool(user_row["is_demo"]),
            "created_at": user_row["created_at"],
            "last_login": now.isoformat(),
        }


def change_user_password(
    user_id: int,
    old_password: str,
    new_password: str,
    confirm_password: str,
    db_path: Path | None = None,
) -> None:
    if len(new_password) < 8:
        raise ValueError("New password must be at least 8 characters.")
    if new_password != confirm_password:
        raise ValueError("New passwords do not match.")
    with _db(db_path) as conn:
        row = conn.execute("SELECT password_hash FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row or not verify_password(old_password, row["password_hash"]):
            raise ValueError("Current password is incorrect.")
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (hash_password(new_password), user_id),
        )


def delete_user_account(user_id: int, password: str, db_path: Path | None = None) -> None:
    with _db(db_path) as conn:
        row = conn.execute("SELECT password_hash FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row or not verify_password(password, row["password_hash"]):
            raise ValueError("Password verification failed. Account was not deleted.")
        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))


# ==============================================================================
# Role Permissions (Enforced in Code & UI)
# ==============================================================================
def can_upload_or_audit(role: str) -> bool:
    return role in ("Regulator", "Mine Operator")


def can_export_report(role: str) -> bool:
    return role == "Regulator"


def can_view_all_users_overview(role: str) -> bool:
    return role == "Regulator"


def assert_role(role: str, capability: str) -> None:
    if capability == "upload_or_audit" and not can_upload_or_audit(role):
        raise PermissionError("Viewer role is read-only and cannot upload data or run audits.")
    if capability == "export_report" and not can_export_report(role):
        raise PermissionError("Only Regulator accounts can export PDF/HTML reports.")


# ==============================================================================
# Per-user Persisted Mines & Audits
# ==============================================================================
def save_user_mine(user_id: int, mine_dict: dict[str, Any], db_path: Path | None = None) -> None:
    init_auth_db(db_path)
    now = datetime.now(timezone.utc).isoformat()
    with _db(db_path) as conn:
        conn.execute(
            """
            INSERT INTO user_mines (user_id, mine_id, mine_json, created_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id, mine_id) DO UPDATE SET mine_json = excluded.mine_json
            """,
            (user_id, str(mine_dict["mine_id"]), json.dumps(mine_dict), now),
        )


def load_user_mines(user_id: int, db_path: Path | None = None) -> list[dict[str, Any]]:
    init_auth_db(db_path)
    with _db(db_path) as conn:
        rows = conn.execute(
            "SELECT mine_json FROM user_mines WHERE user_id = ? ORDER BY created_at ASC",
            (user_id,),
        ).fetchall()
        return [json.loads(r["mine_json"]) for r in rows]


def save_user_audit_summary(user_id: int, summary: dict[str, Any], db_path: Path | None = None) -> None:
    init_auth_db(db_path)
    now = datetime.now(timezone.utc).isoformat()
    with _db(db_path) as conn:
        conn.execute(
            """
            INSERT INTO user_audits (
                user_id, mine_id, mine_name, district, mineral, verdict,
                extracted_tonnes, remaining_pct, veg_lost_ha, trees_to_replant, is_demo, audited_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, mine_id) DO UPDATE SET
                verdict = excluded.verdict,
                extracted_tonnes = excluded.extracted_tonnes,
                remaining_pct = excluded.remaining_pct,
                veg_lost_ha = excluded.veg_lost_ha,
                trees_to_replant = excluded.trees_to_replant,
                is_demo = excluded.is_demo,
                audited_at = excluded.audited_at
            """,
            (
                user_id,
                summary["mine_id"],
                summary["mine_name"],
                summary["district"],
                summary["mineral"],
                summary["verdict"],
                float(summary["extracted_tonnes"]),
                float(summary["remaining_pct"]),
                float(summary["veg_lost_ha"]),
                int(summary["trees_to_replant"]),
                int(bool(summary.get("is_demo", False))),
                now,
            ),
        )


def load_audit_summaries(user_id: int, role: str, db_path: Path | None = None) -> list[dict[str, Any]]:
    init_auth_db(db_path)
    with _db(db_path) as conn:
        if can_view_all_users_overview(role):
            rows = conn.execute(
                """
                SELECT a.*, u.full_name AS auditor_name, u.organisation AS auditor_org
                FROM user_audits a
                JOIN users u ON a.user_id = u.id
                ORDER BY a.audited_at DESC
                """
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT a.*, u.full_name AS auditor_name, u.organisation AS auditor_org
                FROM user_audits a
                JOIN users u ON a.user_id = u.id
                WHERE a.user_id = ?
                ORDER BY a.audited_at DESC
                """,
                (user_id,),
            ).fetchall()
        return [dict(r) for r in rows]


# ==============================================================================
# Government -> Mine Owner / Operator Alert Dispatch Store
# ==============================================================================
def dispatch_govt_notice(
    sender_name: str,
    sender_role: str,
    mine_id: str,
    mine_name: str,
    district: str,
    operator_name: str,
    recipient_email: str,
    directive_type: str,
    severity: str,
    alert_summary: str,
    remarks: str,
    deadline_date: str,
    db_path: Path | None = None,
) -> dict[str, Any]:
    """Send an official compliance/safety notice from Regulator to a Mine Owner or Operator."""
    if sender_role != "Regulator":
        raise PermissionError("Only Government Regulator accounts can issue official mine alerts/notices.")
    if not recipient_email.strip() or "@" not in recipient_email:
        raise ValueError("Please enter a valid recipient email for the mine owner or operator.")
    if not alert_summary.strip():
        raise ValueError("Alert summary cannot be empty.")

    init_auth_db(db_path)
    now = datetime.now(timezone.utc).isoformat()
    with _db(db_path) as conn:
        count = conn.execute("SELECT COUNT(*) FROM dispatched_notices").fetchone()[0] + 1
        notice_ref = f"ODMG-2026-{count:04d}"
        cur = conn.execute(
            """
            INSERT INTO dispatched_notices (
                notice_ref, mine_id, mine_name, district, operator_name, recipient_email,
                directive_type, severity, alert_summary, remarks, deadline_date,
                sender_name, sender_role, status, operator_response, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Sent', '', ?, ?)
            """,
            (
                notice_ref,
                mine_id,
                mine_name,
                district,
                operator_name.strip() or "Mine Lessee",
                recipient_email.strip().lower(),
                directive_type,
                severity,
                alert_summary.strip(),
                remarks.strip(),
                deadline_date,
                sender_name,
                sender_role,
                now,
                now,
            ),
        )
        row = conn.execute("SELECT * FROM dispatched_notices WHERE id = ?", (cur.lastrowid,)).fetchone()
        return dict(row)


def list_dispatched_notices(
    mine_id: str | None = None,
    db_path: Path | None = None,
) -> list[dict[str, Any]]:
    init_auth_db(db_path)
    with _db(db_path) as conn:
        if mine_id:
            rows = conn.execute(
                "SELECT * FROM dispatched_notices WHERE mine_id = ? ORDER BY id DESC",
                (mine_id,),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM dispatched_notices ORDER BY id DESC").fetchall()
        return [dict(r) for r in rows]


def update_notice_status(
    notice_id: int,
    new_status: str,
    operator_response: str,
    actor_role: str,
    db_path: Path | None = None,
) -> dict[str, Any]:
    """Allow Mine Operator to acknowledge/submit action, or Regulator to mark Resolved."""
    if actor_role == "Viewer":
        raise PermissionError("Viewer accounts cannot update notice status.")
    if new_status == "Resolved" and actor_role != "Regulator":
        raise PermissionError("Only a Regulator can close a notice as Resolved.")
    if new_status not in ("Acknowledged", "Action Submitted", "Resolved"):
        raise ValueError("Invalid notice status.")

    init_auth_db(db_path)
    now = datetime.now(timezone.utc).isoformat()
    with _db(db_path) as conn:
        conn.execute(
            """
            UPDATE dispatched_notices
            SET status = ?, operator_response = ?, updated_at = ?
            WHERE id = ?
            """,
            (new_status, operator_response.strip(), now, notice_id),
        )
        row = conn.execute("SELECT * FROM dispatched_notices WHERE id = ?", (notice_id,)).fetchone()
        if not row:
            raise ValueError("Notice not found.")
        return dict(row)


# ==============================================================================
# Streamlit Session Guard & Logout
# ==============================================================================
def logout_session(session_state: Any, notice: str | None = None) -> None:
    """Clear all user, mine, and uploaded raster data from session_state."""
    for k in list(session_state.keys()):
        del session_state[k]
    session_state["logged_out_manually"] = True
    if notice:
        session_state["auth_notice"] = notice


def direct_login_profile(email: str, db_path: Path | None = None) -> dict[str, Any]:
    """Authenticate and directly load a seeded Odisha role profile into session_state."""
    init_auth_db(db_path)
    for _, p_email, _, _, p_pw in DEFAULT_ACCOUNTS:
        if p_email == email:
            user = authenticate_user(p_email, p_pw, db_path=db_path)
            st.session_state["auth_user"] = user
            st.session_state["last_activity_ts"] = time.time()
            st.session_state.pop("logged_out_manually", None)
            return user
    raise ValueError("Profile not found.")


def check_inactivity_and_refresh(session_state: Any, now_ts: float | None = None) -> bool:
    """Return True if session expired due to 30m inactivity and was cleared."""
    now = now_ts if now_ts is not None else time.time()
    last = session_state.get("last_activity_ts")
    if last is not None and (now - float(last)) > INACTIVITY_TIMEOUT_SEC:
        logout_session(session_state, notice="You were logged out after 30 minutes of inactivity.")
        return True
    session_state["last_activity_ts"] = now
    return False


def require_login() -> dict[str, Any]:
    """Ensure an active authenticated session; auto-signs in directly as Regulator on initial open."""
    init_auth_db()
    if "auth_user" in st.session_state and st.session_state["auth_user"] is not None:
        expired = check_inactivity_and_refresh(st.session_state)
        if not expired:
            return st.session_state["auth_user"]

    # Direct login by default so the platform opens already logged in as Chief Regulator
    if not st.session_state.get("logged_out_manually") and default_accounts_enabled():
        try:
            return direct_login_profile(DEFAULT_ACCOUNTS[0][1])
        except Exception:
            pass

    render_login_signup_screen()
    st.stop()


def render_login_signup_screen() -> None:
    st.markdown(
        """
        <div style="max-width:600px;margin:14px auto 22px auto;text-align:center;
                    background:linear-gradient(135deg,#0f1f24 0%,#0b151a 100%);
                    border:1px solid #1e3a34;border-radius:16px;padding:24px 20px;
                    box-shadow:0 16px 40px rgba(0,0,0,0.45);">
          <div style="font-size:12px;font-weight:700;letter-spacing:1.4px;color:#34d399;text-transform:uppercase;margin-bottom:6px;">
            Odisha Satellite Intelligence · Team NEXORA
          </div>
          <h1 style="color:#f8fafc;margin:0 0 6px 0;font-size:32px;">
            🌿 MineAudit AI <span style="font-size:15px;color:#38bdf8;font-weight:600;">mineaudit.ai</span>
          </h1>
          <p style="color:#94a3b8;font-size:14px;margin:0;">
            3D Terrain Audits · Extraction Ledgers · Worker Safety · Native Forest Reclamation
          </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    if st.session_state.get("auth_notice"):
        st.warning(st.session_state.pop("auth_notice"))

    col_pad_l, col_main, col_pad_r = st.columns([1, 2, 1])
    with col_main:
        tab_login, tab_signup = st.tabs(["🔐 Login", "📝 Sign Up"])

        with tab_login:
            with st.form("login_form"):
                email = st.text_input("Email", placeholder="name@organisation.in")
                password = st.text_input("Password", type="password")
                submitted = st.form_submit_button("Sign In", type="primary", use_container_width=True)
            if submitted:
                try:
                    user = authenticate_user(email, password)
                    st.session_state["auth_user"] = user
                    st.session_state["last_activity_ts"] = time.time()
                    st.session_state.pop("logged_out_manually", None)
                    st.rerun()
                except ValueError as exc:
                    st.error(str(exc))

            if default_accounts_enabled():
                st.info(
                    "**Direct Login Accounts (Odisha Directorate & Operators):**\n"
                    "- **Arjun Patnaik (Regulator):** `arjun.patnaik@odishamineaudit.in` / `Odisha@Reg2026`\n"
                    "- **Satyajit Mohanty (Mine Operator):** `satyajit.mohanty@odishamineaudit.in` / `Odisha@Opr2026`\n"
                    "- **Ananya Tripathy (Viewer):** `ananya.tripathy@odishamineaudit.in` / `Odisha@View2026`"
                )
                st.caption("One-click direct sign-in:")
                dc1, dc2, dc3 = st.columns(3)
                for col, (p_name, p_email, _, p_role, p_pw) in zip((dc1, dc2, dc3), DEFAULT_ACCOUNTS):
                    if col.button(f"{p_name} ({p_role})", key=f"quick_{p_email}", use_container_width=True):
                        try:
                            direct_login_profile(p_email)
                            st.rerun()
                        except ValueError as exc:
                            st.error(str(exc))

        with tab_signup:
            with st.form("signup_form"):
                full_name = st.text_input("Full Name")
                s_email = st.text_input("Email", placeholder="name@organisation.in")
                org = st.text_input("Organisation", placeholder="e.g. Odisha Mining Corp / DMG")
                role = st.selectbox("Role", ROLES)
                pw1 = st.text_input("Password (min 8 chars)", type="password")
                if pw1:
                    _, hint = password_strength_hint(pw1)
                    st.caption(hint)
                else:
                    st.caption("Minimum 8 characters; mix uppercase, numbers & symbols.")
                pw2 = st.text_input("Confirm Password", type="password")
                s_sub = st.form_submit_button("Create Account", type="primary", use_container_width=True)

            if s_sub:
                try:
                    user = register_user(full_name, s_email, org, role, pw1, pw2)
                    st.session_state["auth_user"] = user
                    st.session_state["last_activity_ts"] = time.time()
                    st.session_state.pop("logged_out_manually", None)
                    st.success("Account created! Entering MineAudit AI...")
                    st.rerun()
                except ValueError as exc:
                    st.error(str(exc))

        st.caption(
            "Local prototype authentication stored in SQLite (users.db) with bcrypt hashing. "
            "For production deployment, place behind HTTPS and a hosted identity provider."
        )
