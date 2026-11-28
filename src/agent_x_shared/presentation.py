"""Shared presentation assets, outside the versioned product API."""

from importlib.resources import files

from fastapi import FastAPI, HTTPException
from fastapi.responses import Response


def install_json_assets(app: FastAPI, prefix: str = "/assets") -> None:
    @app.get(prefix + "/{asset}", include_in_schema=False)
    def json_asset(asset: str):
        if asset not in {"json-viewer.js", "json-viewer.css"}:
            raise HTTPException(404, "Asset not found")
        content = files("agent_x_shared").joinpath("web/" + asset).read_text(encoding="utf-8")
        return Response(content, media_type="text/javascript" if asset.endswith(".js") else "text/css",
                        headers={"Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff"})
