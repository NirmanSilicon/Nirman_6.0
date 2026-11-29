"""Bounded, non-executing checks for uploaded demo attachments.

This is a basic format and indicator check, not an antivirus engine.
Uploaded bytes are written to a server-generated path in a temporary directory
and removed as soon as this function returns.
"""

import tempfile
from pathlib import Path, PurePosixPath

from fastapi import HTTPException, UploadFile

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MIME_BY_SUFFIX = {
    ".txt": "text/plain",
    ".md": "text/markdown",
    ".csv": "text/csv",
    ".json": "application/json",
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
}
EICAR_MARKER = b"EICAR-STANDARD-ANTIVIRUS-TEST-FILE"


def _safe_display_name(filename: str | None) -> str:
    # Browsers normally send a basename, but never trust a client-supplied path.
    name = PurePosixPath((filename or "attachment").replace("\\", "/")).name
    if name in {"", ".", ".."}:
        raise HTTPException(status_code=400, detail="Invalid attachment filename.")
    return name[:180]


def _check_signature(suffix: str, data: bytes) -> tuple[bool, str]:
    if suffix in {".txt", ".md", ".csv", ".json"}:
        try:
            data.decode("utf-8-sig")
        except UnicodeDecodeError:
            return False, "Text file is not valid UTF-8."
        if b"\x00" in data:
            return False, "Text file contains binary null bytes."
        return True, "Text encoding and content structure are plausible."
    if suffix == ".pdf":
        return data.startswith(b"%PDF-"), (
            "PDF signature is present."
            if data.startswith(b"%PDF-")
            else "PDF signature does not match the extension."
        )
    if suffix == ".png":
        valid = data.startswith(b"\x89PNG\r\n\x1a\n")
    elif suffix in {".jpg", ".jpeg"}:
        valid = data.startswith(b"\xff\xd8\xff")
    elif suffix == ".gif":
        valid = data.startswith((b"GIF87a", b"GIF89a"))
    elif suffix == ".webp":
        valid = len(data) >= 12 and data.startswith(b"RIFF") and data[8:12] == b"WEBP"
    elif suffix in {".docx", ".xlsx", ".pptx"}:
        valid = data.startswith(b"PK\x03\x04")
    else:
        valid = False
    return valid, (
        "File signature matches the declared type."
        if valid
        else "File signature does not match the declared type."
    )


async def _scan_upload(upload: UploadFile) -> dict:
    filename = _safe_display_name(upload.filename)
    suffix = Path(filename).suffix.lower()
    if suffix not in MIME_BY_SUFFIX:
        raise HTTPException(
            status_code=415,
            detail="Unsupported file type. Attach a text, PDF, image, DOCX, XLSX, or PPTX file.",
        )

    total = 0
    with tempfile.TemporaryDirectory(
        prefix="agenttrust-upload-"
    ) as temporary_directory:
        # The destination is fixed by the server; filename is never used as a path.
        temporary_path = Path(temporary_directory) / "attachment.bin"
        with temporary_path.open("xb") as temporary_file:
            while chunk := await upload.read(64 * 1024):
                total += len(chunk)
                if total > MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        status_code=413, detail="Attachment exceeds the 10 MB limit."
                    )
                temporary_file.write(chunk)
        if total == 0:
            raise HTTPException(
                status_code=400, detail="The selected attachment is empty."
            )
        data = temporary_path.read_bytes()
        valid_signature, signature_note = _check_signature(suffix, data)
        if not valid_signature:
            raise HTTPException(status_code=415, detail=signature_note)

        checks = [
            signature_note,
            "File was stored under a generated temporary name.",
            "Uploaded content was not executed.",
        ]
        indicators: list[str] = []
        if data.startswith((b"MZ", b"\x7fELF")):
            indicators.append("Executable file signature")
        if EICAR_MARKER in data:
            indicators.append("EICAR test-string indicator")
        if suffix == ".pdf" and (b"/JavaScript" in data or b"/JS" in data):
            indicators.append("PDF JavaScript indicator")

        if indicators:
            checks.append("Suspicious indicator(s): " + ", ".join(indicators))
            verdict = "SUSPICIOUS"
            summary = (
                "Basic checks found suspicious content; policy will block this request."
            )
        else:
            checks.append("No configured suspicious indicators were found.")
            verdict = "CLEAN"
            summary = (
                "Basic format checks passed. This is not a malware-detection guarantee."
            )

        return {
            "file_name": filename,
            "file_type": MIME_BY_SUFFIX[suffix],
            "size_bytes": total,
            "verdict": verdict,
            "checks": checks,
            "summary": summary,
        }


async def scan_upload(upload: UploadFile) -> dict:
    """Validate and scan an upload, always closing the request stream."""
    try:
        return await _scan_upload(upload)
    finally:
        await upload.close()
