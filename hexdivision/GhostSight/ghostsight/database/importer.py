"""Copy scans saved as files into the database.

This only reads the scan folders. It never changes or deletes a file.
"""

import sqlite3
from dataclasses import dataclass
from pathlib import Path

from ghostsight.database.scan_sync import is_scan_folder
from ghostsight.database.store import has_scan, save_scan
from ghostsight.reporting.scan_finder import SCAN_DATA_FILE
from ghostsight.reporting.scan_reader import ScanDataError, read_scan_file


@dataclass(frozen=True)
class ImportResult:
    """Folder names, sorted into what happened to each."""

    imported: tuple[str, ...]
    already_there: tuple[str, ...]
    damaged: tuple[str, ...]


def _scan_folders(scans_root: Path) -> list[Path]:
    """Real scan_NNN folders that hold a scan file. Links are ignored."""
    if not scans_root.is_dir():
        return []
    folders: list[Path] = []
    for child in sorted(scans_root.iterdir()):
        if child.is_symlink() or not child.is_dir():
            continue
        if is_scan_folder(child, scans_root) and (child / SCAN_DATA_FILE).is_file():
            folders.append(child)
    return folders


def import_scans(conn: sqlite3.Connection, scans_root: Path) -> ImportResult:
    """Save every scan that is not in the database yet.

    A scan already in the database is left alone, so the database wins.
    A damaged file is reported and skipped.
    """
    imported: list[str] = []
    already_there: list[str] = []
    damaged: list[str] = []
    for folder in _scan_folders(scans_root):
        name = folder.name
        if has_scan(conn, name):
            already_there.append(name)
            continue
        try:
            scan = read_scan_file(folder / SCAN_DATA_FILE)
        except (ScanDataError, OSError):
            damaged.append(name)
            continue
        save_scan(conn, name, scan)
        imported.append(name)
    return ImportResult(tuple(imported), tuple(already_there), tuple(damaged))
