"""Store scans in a local SQLite database.

This module only talks to the database file it is given. It knows nothing
about the command line or the scan folders. Every query passes its values
as parameters, never inside the SQL text, so scan text cannot change what
a query does.

The schema version is kept in PRAGMA user_version. To change the tables
later, add a new entry to MIGRATIONS and never edit an old one.
"""

import json
import os
import sqlite3
from pathlib import Path

from ghostsight.reporting.models import (
    Finding,
    FindingStatus,
    ScanResult,
    Service,
)


class DatabaseError(Exception):
    """The database could not be opened, read or written."""


class ScanNotInDatabaseError(DatabaseError):
    """No scan with that name is stored. The message never echoes the name."""


def _marks(count: int) -> str:
    """Return "?, ?, ?" with the given number of placeholders."""
    return ", ".join("?" * count)


_VERSION_1 = """
CREATE TABLE scans (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    target TEXT NOT NULL,
    scan_id TEXT NOT NULL,
    profile TEXT NOT NULL,
    started_at TEXT NOT NULL,
    finished_at TEXT NOT NULL,
    duration_seconds REAL NOT NULL,
    scanner TEXT NOT NULL,
    authorised INTEGER NOT NULL,
    ai_analysis TEXT NOT NULL,
    analysis_performed INTEGER NOT NULL
);
CREATE TABLE services (
    scan_row INTEGER NOT NULL REFERENCES scans (id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    host TEXT NOT NULL,
    port INTEGER NOT NULL,
    protocol TEXT NOT NULL,
    name TEXT NOT NULL,
    version TEXT NOT NULL,
    extra_info TEXT NOT NULL,
    state TEXT NOT NULL,
    cpe TEXT NOT NULL,
    product TEXT NOT NULL,
    product_version TEXT NOT NULL,
    PRIMARY KEY (scan_row, position)
);
CREATE TABLE findings (
    scan_row INTEGER NOT NULL REFERENCES scans (id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    severity TEXT NOT NULL,
    confidence REAL NOT NULL,
    status TEXT NOT NULL,
    cvss_score REAL,
    evidence TEXT NOT NULL,
    remediation TEXT NOT NULL,
    affected_service TEXT NOT NULL,
    PRIMARY KEY (scan_row, position)
);
CREATE TABLE finding_cves (
    scan_row INTEGER NOT NULL,
    finding_position INTEGER NOT NULL,
    position INTEGER NOT NULL,
    cve_id TEXT NOT NULL,
    PRIMARY KEY (scan_row, finding_position, position),
    FOREIGN KEY (scan_row, finding_position)
        REFERENCES findings (scan_row, position) ON DELETE CASCADE
);
CREATE INDEX finding_cves_by_cve ON finding_cves (cve_id);
CREATE TABLE notes (
    scan_row INTEGER NOT NULL REFERENCES scans (id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('scan', 'validation')),
    position INTEGER NOT NULL,
    text TEXT NOT NULL,
    PRIMARY KEY (scan_row, kind, position)
);
"""

# Entry n changes the database from version n to version n + 1.
MIGRATIONS = (_VERSION_1,)
SCHEMA_VERSION = len(MIGRATIONS)

_INSERT_SCAN = (
    "INSERT INTO scans (name, target, scan_id, profile, started_at, "
    "finished_at, duration_seconds, scanner, authorised, ai_analysis, "
    f"analysis_performed) VALUES ({_marks(11)})"
)
_INSERT_SERVICE = (
    "INSERT INTO services (scan_row, position, host, port, protocol, name, "
    "version, extra_info, state, cpe, product, product_version) "
    f"VALUES ({_marks(12)})"
)
_INSERT_FINDING = (
    "INSERT INTO findings (scan_row, position, title, description, severity, "
    "confidence, status, cvss_score, evidence, remediation, "
    f"affected_service) VALUES ({_marks(11)})"
)
_INSERT_CVE = (
    "INSERT INTO finding_cves (scan_row, finding_position, position, cve_id) "
    f"VALUES ({_marks(4)})"
)
_INSERT_NOTE = (
    "INSERT INTO notes (scan_row, kind, position, text) "
    f"VALUES ({_marks(4)})"
)


def _create_private_file(path: Path) -> None:
    """Create the file with mode 0600 if it does not exist yet."""
    path.parent.mkdir(parents=True, exist_ok=True)
    handle = os.open(path, os.O_CREAT | os.O_WRONLY, 0o600)
    os.close(handle)


def _migrate(conn: sqlite3.Connection) -> None:
    """Bring the database up to SCHEMA_VERSION, or refuse if it is newer."""
    try:
        version = conn.execute("PRAGMA user_version").fetchone()[0]
        if version > SCHEMA_VERSION:
            raise DatabaseError(
                "This database was made by a newer GhostSight. Update "
                "GhostSight. The database file was not changed."
            )
        for number in range(version, SCHEMA_VERSION):
            conn.executescript(
                "BEGIN;\n"
                f"{MIGRATIONS[number]}\n"
                f"PRAGMA user_version = {number + 1};\n"
                "COMMIT;"
            )
    except sqlite3.Error as error:
        raise DatabaseError("The database file could not be used.") from error


def open_database(path: Path) -> sqlite3.Connection:
    """Open the database, creating or upgrading it if needed."""
    try:
        _create_private_file(path)
        conn = sqlite3.connect(path)
    except (OSError, sqlite3.Error) as error:
        raise DatabaseError("The database file could not be opened.") from error
    try:
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        _migrate(conn)
    except sqlite3.Error as error:
        conn.close()
        raise DatabaseError("The database file could not be used.") from error
    except DatabaseError:
        conn.close()
        raise
    return conn


def _dump_list(items: list[str]) -> str:
    return json.dumps(items)


def _load_list(text: str) -> list[str]:
    value = json.loads(text)
    if not isinstance(value, list) or not all(isinstance(i, str) for i in value):
        raise ValueError("not a list of text")
    return value


def _write_scan(conn: sqlite3.Connection, name: str, scan: ScanResult) -> None:
    conn.execute("DELETE FROM scans WHERE name = ?", (name,))
    cursor = conn.execute(
        _INSERT_SCAN,
        (
            name,
            scan.target,
            scan.scan_id,
            scan.profile,
            scan.started_at,
            scan.finished_at,
            scan.duration_seconds,
            scan.scanner,
            int(scan.authorised),
            scan.ai_analysis,
            int(scan.analysis_performed),
        ),
    )
    row = cursor.lastrowid
    conn.executemany(
        _INSERT_SERVICE,
        [
            (
                row,
                position,
                service.host,
                service.port,
                service.protocol,
                service.name,
                service.version,
                service.extra_info,
                service.state,
                _dump_list(service.cpe),
                service.product,
                service.product_version,
            )
            for position, service in enumerate(scan.services)
        ],
    )
    conn.executemany(
        _INSERT_FINDING,
        [
            (
                row,
                position,
                finding.title,
                finding.description,
                finding.severity,
                finding.confidence,
                finding.status.value,
                finding.cvss_score,
                _dump_list(finding.evidence),
                finding.remediation,
                finding.affected_service,
            )
            for position, finding in enumerate(scan.findings)
        ],
    )
    conn.executemany(
        _INSERT_CVE,
        [
            (row, finding_position, position, cve_id)
            for finding_position, finding in enumerate(scan.findings)
            for position, cve_id in enumerate(finding.cve_ids)
        ],
    )
    notes = (("scan", scan.notes), ("validation", scan.validation_notes))
    conn.executemany(
        _INSERT_NOTE,
        [
            (row, kind, position, text)
            for kind, items in notes
            for position, text in enumerate(items)
        ],
    )


def save_scan(conn: sqlite3.Connection, name: str, scan: ScanResult) -> None:
    """Store a scan under a folder name, replacing any earlier copy.

    It all happens in one transaction. If anything fails, the earlier copy
    is kept exactly as it was.
    """
    try:
        with conn:
            _write_scan(conn, name, scan)
    except (sqlite3.Error, UnicodeError) as error:
        raise DatabaseError("The scan could not be saved to the database.") from error


def _read_scan(conn: sqlite3.Connection, name: str) -> ScanResult:
    scan_row = conn.execute("SELECT * FROM scans WHERE name = ?", (name,)).fetchone()
    if scan_row is None:
        raise ScanNotInDatabaseError(
            "This scan is not in the database yet. Run: ghostsight db import"
        )
    row_id = scan_row["id"]

    services = [
        Service(
            host=row["host"],
            port=row["port"],
            protocol=row["protocol"],
            name=row["name"],
            version=row["version"],
            extra_info=row["extra_info"],
            state=row["state"],
            cpe=_load_list(row["cpe"]),
            product=row["product"],
            product_version=row["product_version"],
        )
        for row in conn.execute(
            "SELECT * FROM services WHERE scan_row = ? ORDER BY position", (row_id,)
        )
    ]

    cves: dict[int, list[str]] = {}
    for row in conn.execute(
        "SELECT finding_position, cve_id FROM finding_cves "
        "WHERE scan_row = ? ORDER BY finding_position, position",
        (row_id,),
    ):
        cves.setdefault(row["finding_position"], []).append(row["cve_id"])

    findings = [
        Finding(
            title=row["title"],
            description=row["description"],
            severity=row["severity"],
            confidence=row["confidence"],
            status=FindingStatus(row["status"]),
            cve_ids=cves.get(row["position"], []),
            cvss_score=row["cvss_score"],
            evidence=_load_list(row["evidence"]),
            remediation=row["remediation"],
            affected_service=row["affected_service"],
        )
        for row in conn.execute(
            "SELECT * FROM findings WHERE scan_row = ? ORDER BY position", (row_id,)
        )
    ]

    notes: dict[str, list[str]] = {"scan": [], "validation": []}
    for row in conn.execute(
        "SELECT kind, text FROM notes WHERE scan_row = ? ORDER BY kind, position",
        (row_id,),
    ):
        notes[row["kind"]].append(row["text"])

    return ScanResult(
        target=scan_row["target"],
        scan_id=scan_row["scan_id"],
        profile=scan_row["profile"],
        started_at=scan_row["started_at"],
        finished_at=scan_row["finished_at"],
        duration_seconds=scan_row["duration_seconds"],
        scanner=scan_row["scanner"],
        authorised=bool(scan_row["authorised"]),
        notes=notes["scan"],
        services=services,
        findings=findings,
        ai_analysis=scan_row["ai_analysis"],
        validation_notes=notes["validation"],
        analysis_performed=bool(scan_row["analysis_performed"]),
    )


def load_scan(conn: sqlite3.Connection, name: str) -> ScanResult:
    """Return the stored scan, or raise ScanNotInDatabaseError."""
    try:
        return _read_scan(conn, name)
    except (sqlite3.Error, ValueError, TypeError) as error:
        raise DatabaseError(
            "The database holds damaged data for this scan."
        ) from error


def scan_names(conn: sqlite3.Connection) -> list[str]:
    """Return the names of all stored scans in sorted order."""
    try:
        rows = conn.execute("SELECT name FROM scans ORDER BY name").fetchall()
    except sqlite3.Error as error:
        raise DatabaseError("The database could not be read.") from error
    return [row["name"] for row in rows]


def has_scan(conn: sqlite3.Connection, name: str) -> bool:
    """Return True if a scan with this folder name is stored."""
    try:
        row = conn.execute("SELECT 1 FROM scans WHERE name = ?", (name,)).fetchone()
    except sqlite3.Error as error:
        raise DatabaseError("The database could not be read.") from error
    return row is not None


def scans_mentioning_cve(conn: sqlite3.Connection, cve_id: str) -> list[str]:
    """Return the names of scans with a finding for this CVE, sorted.

    Case and surrounding spaces are ignored.
    """
    wanted = cve_id.strip().upper()
    try:
        rows = conn.execute(
            "SELECT DISTINCT scans.name AS name FROM scans "
            "JOIN finding_cves ON finding_cves.scan_row = scans.id "
            "WHERE UPPER(finding_cves.cve_id) = ? ORDER BY scans.name",
            (wanted,),
        ).fetchall()
    except sqlite3.Error as error:
        raise DatabaseError("The database could not be searched.") from error
    return [row["name"] for row in rows]
