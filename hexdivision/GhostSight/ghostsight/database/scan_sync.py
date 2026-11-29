"""Keeps the SQLite database in step with saved scan folders."""

import logging
import re
from pathlib import Path

from ghostsight.database.store import open_database, save_scan
from ghostsight.paths import get_home_dir
from ghostsight.reporting.models import ScanResult

logger = logging.getLogger(__name__)

DATABASE_FILE = "ghostsight.db"
SCAN_FOLDER = re.compile(r"scan_[0-9]{1,9}")


def get_database_path() -> Path:
    """Return the path of the scan database."""
    return get_home_dir() / "output" / DATABASE_FILE


def is_scan_folder(directory: Path, scans_root: Path) -> bool:
    """Return True for a scan_NNN folder directly inside the scans root.

    Reports can be written to any folder (the report command accepts
    --output). Only real scan folders get a database row.
    """
    if SCAN_FOLDER.fullmatch(directory.name) is None:
        return False
    return directory.parent.resolve() == scans_root.resolve()


def save_scan_to_database(
    scan: ScanResult, directory: Path, scans_root: Path
) -> bool:
    """Save the scan under its folder name. Return True if it was saved.

    A database problem raises DatabaseError, so the caller can stop
    before any file is written.
    """
    if not is_scan_folder(directory, scans_root):
        return False
    conn = open_database(get_database_path())
    try:
        save_scan(conn, directory.name, scan)
    finally:
        conn.close()
    logger.info("Saved %s to the database", directory.name)
    return True
