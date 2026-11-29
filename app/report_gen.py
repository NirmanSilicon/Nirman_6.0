"""HTML and PDF summary report generator for MineAudit AI."""
from __future__ import annotations

import base64
import io
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Image as RLImage, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _render_summary_figure(
    sat_before_rgb: np.ndarray,
    sat_after_rgb: np.ndarray,
    change_rgb: np.ndarray,
    drop_m: np.ndarray,
) -> bytes:
    fig, axes = plt.subplots(1, 4, figsize=(13, 3.2), dpi=130)
    axes[0].imshow(sat_before_rgb)
    axes[0].set_title("Satellite Before", fontsize=9)
    axes[1].imshow(sat_after_rgb)
    axes[1].set_title("Satellite After", fontsize=9)
    axes[2].imshow(change_rgb)
    axes[2].set_title("Tree Loss (Red)", fontsize=9)
    im = axes[3].imshow(drop_m, cmap="inferno")
    axes[3].set_title("DEM Drop (m)", fontsize=9)
    fig.colorbar(im, ax=axes[3], fraction=0.046, pad=0.04)
    for ax in axes:
        ax.axis("off")
    fig.tight_layout()
    buf = io.BytesIO()
    fig.savefig(buf, format="png", bbox_inches="tight")
    plt.close(fig)
    return buf.getvalue()


def generate_html_report(
    meta: dict[str, Any],
    extraction_summary: dict[str, Any],
    veg_summary: dict[str, Any],
    classified_df: pd.DataFrame,
    replant_df: pd.DataFrame,
    alerts: list[dict[str, str]],
    sat_before_rgb: np.ndarray,
    sat_after_rgb: np.ndarray,
    change_rgb: np.ndarray,
    drop_m: np.ndarray,
) -> str:
    img_bytes = _render_summary_figure(sat_before_rgb, sat_after_rgb, change_rgb, drop_m)
    b64 = base64.b64encode(img_bytes).decode("ascii")
    demo_banner = ""

    alerts_html = "".join(
        f"<li><b>[{a['severity'].upper()}]</b> {a['message']} — {a['detail']}</li>"
        for a in alerts[:20]
    )
    zone_rows = "".join(
        f"<tr><td>{r['zone_id']}</td><td>{r['status']}</td><td>{r['extracted_tonnes']:,.0f}</td>"
        f"<td>{r['pct_reserve_remaining']:.1f}%</td><td>{r['veg_loss_ha']:.2f}</td><td>{r['p90_slope_deg']:.1f}°</td></tr>"
        for _, r in classified_df.head(25).iterrows()
    )
    replant_rows = "".join(
        f"<tr><td>{r['zone_id']}</td><td>{r['trees_to_plant']:,}</td><td>{r['recommended_species']}</td></tr>"
        for _, r in replant_df.iterrows()
    )

    return f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>MineAudit AI Report — {meta.get('mine_name')}</title>
  <style>
    body {{ font-family: Arial, sans-serif; margin: 28px; color: #1e293b; }}
    h1, h2 {{ color: #14532d; }}
    .grid {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 14px 0; }}
    .kpi {{ border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; background: #f8fafc; }}
    .kpi span {{ font-size: 12px; color: #64748b; display: block; }}
    .kpi b {{ font-size: 18px; color: #0f172a; }}
    table {{ border-collapse: collapse; width: 100%; margin: 10px 0 20px; font-size: 12px; }}
    th, td {{ border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }}
    th {{ background: #14532d; color: #ffffff; }}
    .limits {{ background: #f1f5f9; border-left: 4px solid #0284c7; padding: 10px 14px; font-size: 12px; }}
  </style>
</head>
<body>
  <h1>MineAudit AI (mineaudit.ai) — Satellite Audit Summary Report</h1>
  <p>Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')} | Mine: <b>{meta.get('mine_name')}</b> ({meta.get('district', '')}, {meta.get('state')}) | Mineral: <b>{meta.get('mineral_type')}</b> | Period: {meta.get('year_before')} → {meta.get('year_after')} | Coordinates: {meta.get('coordinates_quality', 'approximate')}</p>
  {demo_banner}

  <div class="grid">
    <div class="kpi"><span>Reserve at Start</span><b>{extraction_summary['reserve_start_tonnes']:,.0f} t</b></div>
    <div class="kpi"><span>Extracted So Far</span><b>{extraction_summary['extracted_tonnes']:,.0f} t</b></div>
    <div class="kpi"><span>Remaining Reserve</span><b>{extraction_summary['remaining_tonnes']:,.0f} t ({extraction_summary['pct_remaining']}%)</b></div>
    <div class="kpi"><span>Vegetation Area Lost</span><b>{veg_summary['area_lost_ha']} ha ({veg_summary['pct_lost']}%)</b></div>
    <div class="kpi"><span>Estimated Trees Lost</span><b>{veg_summary['trees_lost_est']:,} (ESTIMATE)</b></div>
    <div class="kpi"><span>Replanting Required ({meta.get('replanting_ratio')})</span><b>{veg_summary['replanting_required']:,} trees</b></div>
  </div>

  <h2>Visual Change &amp; Elevation Maps</h2>
  <img src="data:image/png;base64,{b64}" style="max-width:100%;border:1px solid #cbd5e1;border-radius:6px;" />

  <h2>Key Alerts</h2>
  <ul>{alerts_html}</ul>

  <h2>Zone Classification Summary (Top 25 Zones)</h2>
  <table>
    <tr><th>Zone</th><th>Status</th><th>Extracted (t)</th><th>Reserve Left (%)</th><th>Veg Lost (ha)</th><th>Slope (P90)</th></tr>
    {zone_rows}
  </table>

  <h2>Suggested Replanting Plan</h2>
  <table>
    <tr><th>Zone</th><th>Trees to Plant</th><th>Recommended Native Species</th></tr>
    {replant_rows}
  </table>

  <div class="limits">
    <b>Assumptions &amp; Limitations:</b>
    Density = {meta.get('density_t_m3')} t/m³; Resolution = {meta.get('pixel_size_m')} m; Vegetation metric = {veg_summary['index_label']}.
    Satellite data captures surface signatures only, not sub-surface ore bodies. Reserve volumes and tree counts are estimates and should be validated with drone or ground surveys.
  </div>
</body>
</html>"""


def generate_pdf_report(
    meta: dict[str, Any],
    extraction_summary: dict[str, Any],
    veg_summary: dict[str, Any],
    classified_df: pd.DataFrame,
    replant_df: pd.DataFrame,
    alerts: list[dict[str, str]],
    sat_before_rgb: np.ndarray,
    sat_after_rgb: np.ndarray,
    change_rgb: np.ndarray,
    drop_m: np.ndarray,
) -> bytes:
    img_bytes = _render_summary_figure(sat_before_rgb, sat_after_rgb, change_rgb, drop_m)
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as img_tmp:
        img_tmp.write(img_bytes)
        img_path = Path(img_tmp.name)

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, title=f"MineAudit AI Report - {meta.get('mine_name')}")
    styles = getSampleStyleSheet()
    story = [
        Paragraph("<b>MineAudit AI — Satellite Audit Summary Report</b>", styles["Title"]),
        Paragraph(
            f"Mine: <b>{meta.get('mine_name')}</b> ({meta.get('state')}) | Mineral: {meta.get('mineral_type')} | "
            f"Years: {meta.get('year_before')} -> {meta.get('year_after')}",
            styles["Normal"],
        ),
        Spacer(1, 10),
    ]

    kpi_rows = [
        ["Metric", "Value"],
        ["Reserve at Start", f"{extraction_summary['reserve_start_tonnes']:,.0f} tonnes"],
        ["Extracted Volume / Tonnes", f"{extraction_summary['volume_extracted_m3']:,.0f} m3 / {extraction_summary['extracted_tonnes']:,.0f} tonnes"],
        ["Remaining Reserve", f"{extraction_summary['remaining_tonnes']:,.0f} tonnes ({extraction_summary['pct_remaining']}%)"],
        ["Vegetation Lost", f"{veg_summary['area_lost_ha']} ha ({veg_summary['pct_lost']}%)"],
        ["Estimated Trees Lost", f"{veg_summary['trees_lost_est']:,} trees (ESTIMATE)"],
        ["Replanting Requirement", f"{veg_summary['replanting_required']:,} trees (Ratio {meta.get('replanting_ratio')})"],
        ["Vegetation Method", veg_summary["index_label"]],
    ]
    tbl = Table(kpi_rows, colWidths=[180, 320])
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#14532d")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
            ]
        )
    )
    story.append(tbl)
    story.append(Spacer(1, 10))
    story.append(RLImage(str(img_path), width=500, height=130))
    story.append(Spacer(1, 10))

    story.append(Paragraph("<b>Top Alerts</b>", styles["Heading4"]))
    for al in alerts[:10]:
        story.append(Paragraph(f"• [{al['severity'].upper()}] {al['message']} — {al['detail']}", styles["Normal"]))
    story.append(Spacer(1, 8))

    if not replant_df.empty:
        story.append(Paragraph("<b>Suggested Replanting Sites</b>", styles["Heading4"]))
        rp_rows = [["Zone", "Trees", "Recommended Species"]]
        for _, r in replant_df.iterrows():
            rp_rows.append([r["zone_id"], f"{r['trees_to_plant']:,}", r["recommended_species"]])
        rp_tbl = Table(rp_rows, colWidths=[70, 90, 340])
        rp_tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#166534")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                ]
            )
        )
        story.append(rp_tbl)
        story.append(Spacer(1, 10))

    story.append(
        Paragraph(
            "<b>Assumptions & Limitations:</b> Satellite imagery sees surface signatures only, not sub-surface reserves. "
            "Reserve figures, tree loss counts, and replanting estimates must be validated with drone or ground surveys.",
            styles["Italic"],
        )
    )
    doc.build(story)
    img_path.unlink(missing_ok=True)
    return buf.getvalue()


def generate_mine_package_pdf(
    mstate: dict[str, Any],
    mine_row: dict[str, Any] | None = None,
) -> bytes:
    """Create a complete All-in-One PDF containing all mine info, Sat Before/After, DEM Before/After, GeoJSON, and Species."""
    import json
    from PIL import Image
    from reportlab.platypus import PageBreak

    sb = mstate["sat_before"]
    sa = mstate["sat_after"]
    db = mstate["dem_before"]
    da = mstate["dem_after"]

    dem_min = float(min(db.elevation_m.min(), da.elevation_m.min()))
    dem_max = float(max(db.elevation_m.max(), da.elevation_m.max()))
    span = max(1.0, dem_max - dem_min)

    def _dem_to_gray_png(elev: np.ndarray) -> bytes:
        scaled = np.clip((elev.astype(np.float32) - dem_min) / span, 0.0, 1.0)
        gray_u8 = np.round(scaled * 255.0).astype(np.uint8)
        b = io.BytesIO()
        Image.fromarray(gray_u8, mode="L").save(b, format="PNG")
        return b.getvalue()

    def _rgb_to_png(rgb: np.ndarray) -> bytes:
        b = io.BytesIO()
        Image.fromarray(rgb.astype(np.uint8), mode="RGB").save(b, format="PNG")
        return b.getvalue()

    tmp_files: list[Path] = []

    def _rl_img(png_bytes: bytes, w_pt: float = 400, h_pt: float = 400) -> RLImage:
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
            tf.write(png_bytes)
            p = Path(tf.name)
        tmp_files.append(p)
        return RLImage(str(p), width=w_pt, height=h_pt)

    lat = float((mine_row or {}).get("latitude", 22.016))
    lon = float((mine_row or {}).get("longitude", 85.432))
    operator = str((mine_row or {}).get("operator", "Odisha Mining Lessee"))
    mine_id = str((mine_row or {}).get("mine_id", "OD-CUSTOM"))

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, title=f"MineAudit Package - {mstate.get('mine_name')}")
    styles = getSampleStyleSheet()

    meta_pairs = [
        ("Mine ID", mine_id),
        ("Mine Name", str(mstate.get("mine_name", ""))),
        ("Operator", operator),
        ("State", "Odisha"),
        ("District", str(mstate.get("district", ""))),
        ("Mineral Type", str(mstate.get("mineral_type", "iron ore"))),
        ("Latitude", f"{lat:.5f}"),
        ("Longitude", f"{lon:.5f}"),
        ("Lease Area (ha)", f"{float(mstate.get('mine_area_ha_override', 500.0)):.2f}"),
        ("Pixel Size (m)", f"{float(mstate.get('pixel_size_m', 15.0)):.2f}"),
        ("Ore Density (t/m3)", f"{float(mstate.get('density_t_m3', 3.0)):.2f}"),
        ("Year Before", str(int(mstate.get("year_before", 2020)))),
        ("Year After", str(int(mstate.get("year_after", 2025)))),
        ("Approved Total Reserve (tonnes)", f"{float(mstate.get('approved_total_reserve_t', 0.0)):.0f}"),
        ("Approved Extraction Limit (tonnes)", f"{float(mstate.get('approved_extraction_limit_t', 0.0)):.0f}"),
        ("Min Worthwhile Reserve (%)", f"{float(mstate.get('min_worthwhile_reserve_pct', 25.0)):.1f}"),
        ("DEM Min Elevation (m)", f"{dem_min:.2f}"),
        ("DEM Max Elevation (m)", f"{dem_max:.2f}"),
        ("Trees Permitted Cut", f"{int(mstate.get('trees_permitted_cut', 35000))}"),
        ("Replanting Ratio", str(mstate.get("replanting_ratio", "1:2"))),
        ("Soil & Rainfall Notes", str(mstate.get("soil_rainfall_notes", ""))),
    ]

    story: list[Any] = [
        Paragraph("<b>MineAudit AI — All-in-One Mine Audit Data Package</b>", styles["Title"]),
        Paragraph("Upload this single PDF into Data Input to load mine parameters, satellite imagery, DEM elevations, lease boundary, and native tree species.", styles["Normal"]),
        Spacer(1, 8),
    ]
    tbl_rows = [["Field", "Value"]] + [[k, v] for k, v in meta_pairs]
    tbl = Table(tbl_rows, colWidths=[195, 305])
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#14532d")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("FONTSIZE", (0, 0), (-1, -1), 8.2),
            ]
        )
    )
    story.append(tbl)

    # Machine-readable JSON summary block on page 1 for guaranteed fidelity
    manifest_obj = {
        "mine_name": str(mstate.get("mine_name", "")),
        "district": str(mstate.get("district", "")),
        "mineral_type": str(mstate.get("mineral_type", "iron ore")),
        "year_before": int(mstate.get("year_before", 2020)),
        "year_after": int(mstate.get("year_after", 2025)),
        "pixel_size_m": float(mstate.get("pixel_size_m", 15.0)),
        "mine_area_ha_override": float(mstate.get("mine_area_ha_override", 500.0)),
        "density_t_m3": float(mstate.get("density_t_m3", 3.0)),
        "approved_total_reserve_t": float(mstate.get("approved_total_reserve_t", 0.0)),
        "approved_extraction_limit_t": float(mstate.get("approved_extraction_limit_t", 0.0)),
        "min_worthwhile_reserve_pct": float(mstate.get("min_worthwhile_reserve_pct", 25.0)),
        "trees_permitted_cut": int(mstate.get("trees_permitted_cut", 35000)),
        "replanting_ratio": str(mstate.get("replanting_ratio", "1:2")),
        "soil_rainfall_notes": str(mstate.get("soil_rainfall_notes", "")),
        "dem_min_m": round(dem_min, 3),
        "dem_max_m": round(dem_max, 3),
    }
    # Machine-readable attachments added below via pypdf so pages remain clean & readable

    # Separate single-image pages so pypdf extracts each plate deterministically
    story.extend([
        PageBreak(),
        Paragraph(f"<b>Plate 1: Satellite BEFORE ({int(mstate.get('year_before', 2020))})</b>", styles["Heading2"]),
        Spacer(1, 8),
        _rl_img(_rgb_to_png(sb.rgb_preview)),
        PageBreak(),
        Paragraph(f"<b>Plate 2: Satellite AFTER ({int(mstate.get('year_after', 2025))})</b>", styles["Heading2"]),
        Spacer(1, 8),
        _rl_img(_rgb_to_png(sa.rgb_preview)),
        PageBreak(),
        Paragraph(f"<b>Plate 3: DEM BEFORE Elevation (Scale: {dem_min:.2f}m to {dem_max:.2f}m)</b>", styles["Heading2"]),
        Spacer(1, 8),
        _rl_img(_dem_to_gray_png(db.elevation_m)),
        PageBreak(),
        Paragraph(f"<b>Plate 4: DEM AFTER Elevation (Scale: {dem_min:.2f}m to {dem_max:.2f}m)</b>", styles["Heading2"]),
        Spacer(1, 8),
        _rl_img(_dem_to_gray_png(da.elevation_m)),
        PageBreak(),
        Paragraph("<b>Lease Boundary GeoJSON &amp; Native Tree Species Reference</b>", styles["Heading2"]),
        Spacer(1, 6),
    ])

    sp_df = mstate.get("species_df")
    if sp_df is not None and not sp_df.empty:
        sp_rows = [list(sp_df.columns)] + sp_df.astype(str).values.tolist()
        sp_tbl = Table(sp_rows, colWidths=[140, 110, 130, 120])
        sp_tbl.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#166534")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("FONTSIZE", (0, 0), (-1, -1), 7.5),
            ])
        )
        story.append(sp_tbl)
        story.append(Spacer(1, 8))

    if mstate.get("boundary_geojson") is not None:
        story.append(Spacer(1, 6))
        story.append(Paragraph(f"<font size='8' color='#334155'><b>Boundary GeoJSON:</b> {json.dumps(mstate['boundary_geojson'])[:400]}</font>", styles["Normal"]))

    doc.build(story)
    for p in tmp_files:
        p.unlink(missing_ok=True)

    # Attach exact structured metadata, GeoJSON boundary, and species CSV inside the single PDF
    from pypdf import PdfReader, PdfWriter
    reader = PdfReader(io.BytesIO(buf.getvalue()))
    writer = PdfWriter()
    writer.append(reader)
    writer.add_attachment("mineaudit_manifest.json", json.dumps(manifest_obj, indent=2).encode("utf-8"))
    if mstate.get("boundary_geojson") is not None:
        writer.add_attachment("lease_boundary.geojson", json.dumps(mstate["boundary_geojson"], indent=2).encode("utf-8"))
    if sp_df is not None and not sp_df.empty:
        writer.add_attachment("native_species.csv", sp_df.to_csv(index=False).encode("utf-8"))
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


