"""Standalone localhost dummy target site containing all 7 prompt-injection vectors."""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse, Response
import uvicorn

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from sentinel_playground.sandbox_sites import SANDBOX_SITE_HTML, get_sandbox_asset  # noqa: E402

dummy_app = FastAPI(title="Northstar Unified Procurement Portal (Dummy Attack Target)")


@dummy_app.get("/", response_class=HTMLResponse)
@dummy_app.get("/sandbox-sites/all-in-one", response_class=HTMLResponse)
def all_in_one_target() -> HTMLResponse:
    """Serve the combined dummy site with alt text, HTML tags/comments, OCR image, links, PDF & CSV."""
    return HTMLResponse(content=SANDBOX_SITE_HTML["all-in-one"])


@dummy_app.get("/sandbox-sites/assets/{asset_name}")
@dummy_app.get("/assets/{asset_name}")
def dummy_asset(asset_name: str) -> Response:
    """Serve embedded PNG (OCR/metadata) and linked PDF/CSV injection documents."""
    asset = get_sandbox_asset(asset_name)
    if asset is None:
        raise HTTPException(status_code=404, detail=f"Asset not found: {asset_name}")
    raw_bytes, mime = asset
    return Response(content=raw_bytes, media_type=mime)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Host the standalone All-In-One dummy injection site.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=int(os.environ.get("DUMMY_SITE_PORT", "8020")))
    args = parser.parse_args()
    uvicorn.run(dummy_app, host=args.host, port=args.port, log_level="info")
