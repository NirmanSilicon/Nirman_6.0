"""Interactive Folium + MarkerCluster maps, 3D Plotly Mine Terrain Surface, Cross-Section, and dark-theme charts."""
from __future__ import annotations

import math
from typing import Any

import cv2
import folium
from folium.plugins import Fullscreen, MarkerCluster, MeasureControl, MiniMap, MousePosition
import numpy as np
import pandas as pd
from PIL import Image
import plotly.express as px
import plotly.graph_objects as go

from .odisha_directory import MINERAL_COLORS


COLOR_HEX = {
    "green": "#22c55e",
    "yellow": "#eab308",
    "red": "#ef4444",
}

ODISHA_CENTER = [20.35, 84.45]


BASEMAP_PRESETS: dict[str, dict[str, str]] = {
    "Real Satellite (Hybrid)": {
        "tiles": "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        "attr": "Esri, Maxar, Earthstar Geographics",
        "name": "Real Satellite (Esri World Imagery)",
    },
    "Topographic Terrain": {
        "tiles": "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
        "attr": "OpenTopoMap (CC-BY-SA)",
        "name": "Topographic Elevation Contours",
    },
    "Dark Command Base": {
        "tiles": "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        "attr": "Esri",
        "name": "Dark Terrain Base",
    },
    "Street Map": {
        "tiles": "OpenStreetMap",
        "attr": "OpenStreetMap contributors",
        "name": "OpenStreetMap Street",
    },
}


def _apply_basemaps_and_controls(m: folium.Map, basemap_mode: str = "Real Satellite (Hybrid)", add_gis_tools: bool = True) -> None:
    """Attach optional hybrid place labels and interactive GIS plugins without competing base layers."""
    if basemap_mode == "Real Satellite (Hybrid)":
        folium.TileLayer(
            tiles="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
            attr="Esri",
            name="Place & District Labels",
            overlay=True,
            control=True,
        ).add_to(m)

    if add_gis_tools:
        Fullscreen(position="topright").add_to(m)
        MeasureControl(position="topleft", primary_length_unit="meters", primary_area_unit="hectares").add_to(m)
        MousePosition(
            position="bottomright",
            prefix="Lat/Lon:",
            separator=" , ",
            empty_string="Hover map for GPS",
            num_digits=5,
        ).add_to(m)
        MiniMap(tile_layer="OpenStreetMap", toggle_display=True, position="bottomleft", width=130, height=110).add_to(m)


def build_odisha_directory_map(
    mines_df: pd.DataFrame,
    odisha_geojson: dict[str, Any],
    districts_geojson: dict[str, Any],
    selected_mine: dict[str, Any] | None = None,
    show_all_mines: bool = True,
    selected_boundary_geojson: dict[str, Any] | None = None,
    basemap_mode: str = "Real Satellite (Hybrid)",
) -> folium.Map:
    if selected_mine is not None:
        center = [float(selected_mine["latitude"]), float(selected_mine["longitude"])]
        zoom = 13
    else:
        center = ODISHA_CENTER
        zoom = 7

    active_cfg = BASEMAP_PRESETS.get(basemap_mode, BASEMAP_PRESETS["Real Satellite (Hybrid)"])
    m = folium.Map(
        location=center,
        zoom_start=zoom,
        tiles=active_cfg["tiles"],
        attr=active_cfg["attr"],
        max_zoom=18,
    )

    folium.GeoJson(
        odisha_geojson,
        name="Odisha State Boundary",
        style_function=lambda _: {"color": "#38bdf8", "weight": 2.4, "fillColor": "#0ea5e9", "fillOpacity": 0.04},
    ).add_to(m)

    folium.GeoJson(
        districts_geojson,
        name="Mining Districts",
        style_function=lambda _: {"color": "#cbd5e1", "weight": 1.2, "dashArray": "4 4", "fillOpacity": 0.02},
        tooltip=folium.GeoJsonTooltip(fields=["district"], aliases=["District:"]),
    ).add_to(m)

    if show_all_mines and not mines_df.empty:
        cluster = MarkerCluster(name="All Odisha Mines (Clustered)")
        for _, r in mines_df.iterrows():
            m_color = MINERAL_COLORS.get(str(r["mineral"]).lower(), "#64748b")
            qual = str(r.get("coordinates_quality", "approximate"))
            qual_note = "Verify location on site" if qual == "approximate" else "Exact lease centroid"
            popup_html = (
                f"<b>{r['mine_name']}</b><br>"
                f"District: {r['district']}<br>"
                f"Mineral: {str(r['mineral']).title()}<br>"
                f"Operator: {r.get('operator', '—')}<br>"
                f"Lease Area: {r.get('lease_area_ha', '—')} ha<br>"
                f"Coords: <b>{qual}</b> ({qual_note})<br>"
                f"<i>ID: {r['mine_id']}</i>"
            )
            folium.CircleMarker(
                location=[float(r["latitude"]), float(r["longitude"])],
                radius=8,
                color="#f8fafc",
                weight=1.5,
                fill=True,
                fill_color=m_color,
                fill_opacity=0.92,
                tooltip=f"{r['mine_name']} | {r['district']} ({r['mineral']})",
                popup=folium.Popup(popup_html, max_width=270),
            ).add_to(cluster)
        cluster.add_to(m)

    if selected_mine is not None:
        slat = float(selected_mine["latitude"])
        slon = float(selected_mine["longitude"])
        lease_ha = float(selected_mine.get("lease_area_ha") or 300.0)
        radius_m = max(450.0, min(4500.0, math.sqrt((lease_ha * 10_000.0) / math.pi)))

        if selected_boundary_geojson is not None:
            folium.GeoJson(
                selected_boundary_geojson,
                name="Selected Lease Boundary",
                style_function=lambda _: {"color": "#34d399", "weight": 3, "fillColor": "#10b981", "fillOpacity": 0.14},
            ).add_to(m)
        else:
            folium.Circle(
                location=[slat, slon],
                radius=radius_m,
                color="#34d399",
                weight=2.5,
                fill=True,
                fill_color="#10b981",
                fill_opacity=0.14,
                tooltip=f"Estimated lease buffer (~{lease_ha:.0f} ha)",
            ).add_to(m)

        qual = str(selected_mine.get("coordinates_quality", "approximate"))
        folium.Marker(
            location=[slat, slon],
            icon=folium.Icon(color="green", icon="star", prefix="fa"),
            tooltip=f"SELECTED: {selected_mine['mine_name']}",
            popup=folium.Popup(
                f"<b>{selected_mine['mine_name']}</b><br>"
                f"District: {selected_mine['district']}<br>"
                f"Mineral: {str(selected_mine['mineral']).title()}<br>"
                f"Lease Area: {lease_ha:.1f} ha<br>"
                f"Coordinates: <b>{qual}</b>",
                max_width=260,
            ),
        ).add_to(m)

    _apply_basemaps_and_controls(m, basemap_mode=basemap_mode, add_gis_tools=True)
    folium.LayerControl().add_to(m)
    return m


def build_offline_odisha_plotly_map(
    mines_df: pd.DataFrame,
    odisha_geojson: dict[str, Any],
    selected_mine: dict[str, Any] | None = None,
) -> go.Figure:
    fig = go.Figure()
    coords = odisha_geojson["features"][0]["geometry"]["coordinates"][0]
    lons = [pt[0] for pt in coords]
    lats = [pt[1] for pt in coords]
    fig.add_trace(
        go.Scatter(
            x=lons, y=lats, mode="lines", fill="toself",
            fillcolor="rgba(16, 185, 129, 0.08)",
            line=dict(color="#38bdf8", width=2.2),
            name="Odisha Boundary", hoverinfo="skip",
        )
    )

    if not mines_df.empty:
        for mineral, grp in mines_df.groupby("mineral"):
            m_color = MINERAL_COLORS.get(str(mineral).lower(), "#64748b")
            fig.add_trace(
                go.Scatter(
                    x=grp["longitude"], y=grp["latitude"], mode="markers",
                    marker=dict(size=10, color=m_color, line=dict(width=1.2, color="#f8fafc")),
                    name=str(mineral).title(),
                    text=grp["mine_name"] + " (" + grp["district"] + ")",
                    hovertemplate="<b>%{text}</b><br>Lat: %{y:.3f}, Lon: %{x:.3f}<extra></extra>",
                )
            )

    if selected_mine is not None:
        fig.add_trace(
            go.Scatter(
                x=[float(selected_mine["longitude"])],
                y=[float(selected_mine["latitude"])],
                mode="markers+text",
                marker=dict(size=17, symbol="star", color="#facc15", line=dict(width=2, color="#052e16")),
                text=[selected_mine["mine_name"]],
                textposition="top center",
                name="Selected Mine",
            )
        )

    fig.update_layout(
        template="plotly_dark",
        title="Odisha Mines Offline Vector Map (No Internet Tiles Required)",
        xaxis_title="Longitude (°E)", yaxis_title="Latitude (°N)",
        height=470, margin=dict(l=20, r=20, t=45, b=25),
        paper_bgcolor="#0b151a", plot_bgcolor="#081014",
        yaxis=dict(scaleanchor="x", scaleratio=1.0),
    )
    return fig


def build_folium_zone_map(
    classified_df: pd.DataFrame,
    overlay_rgb: np.ndarray,
    overlay_name: str = "Satellite After",
    boundary_geojson: dict | None = None,
    replant_df: pd.DataFrame | None = None,
    show_safety_only: bool = False,
    raster_opacity: float = 0.48,
) -> folium.Map:
    center_lat = float(classified_df["center_lat"].mean())
    center_lon = float(classified_df["center_lon"].mean())
    minlat = float(classified_df["minlat"].min())
    maxlat = float(classified_df["maxlat"].max())
    minlon = float(classified_df["minlon"].min())
    maxlon = float(classified_df["maxlon"].max())

    sat_cfg = BASEMAP_PRESETS["Real Satellite (Hybrid)"]
    m = folium.Map(
        location=[center_lat, center_lon],
        zoom_start=14,
        tiles=sat_cfg["tiles"],
        attr=sat_cfg["attr"],
        max_zoom=18,
    )

    if raster_opacity > 0.02:
        folium.raster_layers.ImageOverlay(
            image=overlay_rgb,
            bounds=[[minlat, minlon], [maxlat, maxlon]],
            opacity=float(raster_opacity),
            name=overlay_name,
        ).add_to(m)

    if boundary_geojson is not None:
        folium.GeoJson(
            boundary_geojson,
            name="Mine Lease Boundary",
            style_function=lambda _: {"color": "#38bdf8", "weight": 2.8, "dashArray": "6 3", "fillOpacity": 0.02},
        ).add_to(m)

    grid_group = folium.FeatureGroup(name="Zone Audit Grid (Defined)")
    label_group = folium.FeatureGroup(name="Zone ID & Depth Badges")
    grid_n = max(1, int(classified_df["row"].max()) + 1)

    for _, z in classified_df.iterrows():
        scol = str(z["safety_color"])
        fill = COLOR_HEX.get(scol, "#22c55e")
        status_str = str(z["status"])
        max_drop = float(z["max_drop_m"])
        mean_drop = float(z["mean_drop_m"])
        p90_slope = float(z["p90_slope_deg"])
        lim_pct = (float(z["extracted_tonnes"]) / float(z["zone_limit_t"]) * 100.0) if float(z["zone_limit_t"]) > 0 else 0.0

        if scol == "red":
            border_col = "#ff4d6d" if status_str == "Unsafe" else "#ef4444"
            border_w = 2.4
            dash_cfg = "5 3" if status_str == "Unsafe" else None
            fill_op = 0.42 if show_safety_only else 0.34
        elif scol == "yellow":
            border_col = "#facc15"
            border_w = 1.9
            dash_cfg = None
            fill_op = 0.30 if show_safety_only else 0.24
        else:
            border_col = "#34d399"
            border_w = 1.15
            dash_cfg = None
            fill_op = 0.11 if show_safety_only else 0.08

        popup_html = (
            f"<div style='font-family:Arial,sans-serif;font-size:12px;min-width:230px;'>"
            f"<div style='background:{fill};color:#081014;font-weight:800;padding:5px 8px;border-radius:4px;margin-bottom:6px;'>"
            f"Zone {z['zone_id']} · {status_str.upper()}</div>"
            f"<table style='width:100%;border-collapse:collapse;font-size:11.5px;'>"
            f"<tr><td><b>Cut Depth (Max / Mean):</b></td><td style='text-align:right;'><b>-{max_drop:.1f} m</b> / -{mean_drop:.1f} m</td></tr>"
            f"<tr><td><b>Bench Slope (P90):</b></td><td style='text-align:right;'><b>{p90_slope:.1f}°</b> (mean {z['mean_slope_deg']:.1f}°)</td></tr>"
            f"<tr><td><b>Extracted Mass:</b></td><td style='text-align:right;'>{z['extracted_tonnes']:,.0f} t</td></tr>"
            f"<tr><td><b>Volume Excavated:</b></td><td style='text-align:right;'>{z['extraction_m3']:,.0f} m³</td></tr>"
            f"<tr><td><b>Limit Used:</b></td><td style='text-align:right;'>{lim_pct:.0f}% of {z['zone_limit_t']:,.0f} t</td></tr>"
            f"<tr><td><b>Reserve Left:</b></td><td style='text-align:right;'>{z['pct_reserve_remaining']:.1f}%</td></tr>"
            f"<tr><td><b>Veg Lost:</b></td><td style='text-align:right;'>{z['veg_loss_ha']:.2f} ha ({z['veg_loss_pct']:.1f}%)</td></tr>"
            f"</table>"
            f"<div style='margin-top:5px;padding-top:4px;border-top:1px solid #cbd5e1;color:#334155;font-style:italic;'>{z['reason']}</div>"
            f"</div>"
        )
        rect_kwargs: dict[str, Any] = {
            "bounds": [[z["minlat"], z["minlon"]], [z["maxlat"], z["maxlon"]]],
            "color": border_col,
            "weight": border_w,
            "opacity": 0.92 if scol != "green" else 0.72,
            "fill": True,
            "fill_color": fill,
            "fill_opacity": fill_op,
            "popup": folium.Popup(popup_html, max_width=290),
            "tooltip": (
                f"Zone {z['zone_id']} [{status_str}] · Depth: -{max_drop:.1f}m · "
                f"Slope: {p90_slope:.1f}° · Res Left: {z['pct_reserve_remaining']:.0f}%"
            ),
        }
        if dash_cfg:
            rect_kwargs["dash_array"] = dash_cfg
        folium.Rectangle(**rect_kwargs).add_to(grid_group)

        # Crisp engineering grid label directly inside each zone cell
        if scol in ("red", "yellow") or max_drop >= 2.0:
            tag_bg = "rgba(127, 29, 29, 0.88)" if scol == "red" else ("rgba(113, 63, 18, 0.88)" if scol == "yellow" else "rgba(6, 78, 59, 0.82)")
            tag_fg = "#fecaca" if scol == "red" else ("#fef08a" if scol == "yellow" else "#a7f3d0")
            depth_lbl = f"-{max_drop:.0f}m" if max_drop >= 0.5 else f"-{z['veg_loss_pct']:.0f}%v"
            txt = f"{z['zone_id']}<br><span style='font-size:9px;'>{depth_lbl}</span>" if grid_n <= 10 else f"{z['zone_id']}·{depth_lbl}"
            badge_html = (
                f"<div style='transform:translate(-50%,-50%);background:{tag_bg};border:1px solid {border_col};"
                f"color:{tag_fg};font-size:9.5px;font-weight:700;line-height:1.05;padding:2px 4px;border-radius:4px;"
                f"text-align:center;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,0.65);pointer-events:none;'>{txt}</div>"
            )
            folium.Marker(
                location=[float(z["center_lat"]), float(z["center_lon"])],
                icon=folium.DivIcon(html=badge_html, icon_size=(0, 0)),
            ).add_to(label_group)
        elif grid_n <= 10:
            subtle_html = (
                f"<div style='transform:translate(-50%,-50%);color:rgba(226,232,240,0.72);"
                f"font-size:9px;font-weight:700;text-shadow:0 1px 2px #000;pointer-events:none;'>{z['zone_id']}</div>"
            )
            folium.Marker(
                location=[float(z["center_lat"]), float(z["center_lon"])],
                icon=folium.DivIcon(html=subtle_html, icon_size=(0, 0)),
            ).add_to(label_group)

    grid_group.add_to(m)
    label_group.add_to(m)

    if replant_df is not None and not replant_df.empty:
        rep_group = folium.FeatureGroup(name="Suggested Replanting Sites")
        for _, rp in replant_df.iterrows():
            rp_popup = folium.Popup(
                f"<div style='font-family:Arial,sans-serif;font-size:12px;min-width:210px;'>"
                f"<div style='background:#16a34a;color:#fff;font-weight:800;padding:4px 8px;border-radius:4px;margin-bottom:5px;'>"
                f"🌱 Replant Zone {rp['zone_id']}</div>"
                f"<b>Saplings Target:</b> {rp['trees_to_plant']:,} trees<br>"
                f"<b>Existing Cover:</b> {rp['veg_cover_pct']}%<br>"
                f"<b>Bench Slope:</b> {rp['slope_deg']}° (Safe)<br>"
                f"<b>Native Species:</b> {rp['recommended_species']}</div>",
                max_width=270,
            )
            folium.Marker(
                location=[rp["center_lat"], rp["center_lon"]],
                icon=folium.Icon(color="green", icon="leaf", prefix="fa"),
                tooltip=f"🌱 Replant Zone {rp['zone_id']}: +{rp['trees_to_plant']:,} trees",
                popup=rp_popup,
            ).add_to(rep_group)
        rep_group.add_to(m)

    Fullscreen(position="topright").add_to(m)
    MousePosition(position="bottomright", prefix="GPS:", separator=" , ", empty_string="Hover grid", num_digits=5).add_to(m)
    _apply_basemaps_and_controls(m, basemap_mode="Real Satellite (Hybrid)", add_gis_tools=False)
    folium.LayerControl().add_to(m)
    m.fit_bounds([[minlat, minlon], [maxlat, maxlon]])
    return m


def build_zone_matrix_heatmap(
    classified_df: pd.DataFrame,
    metric_mode: str = "Cut Depth & Safety",
    mine_name: str = "Selected Mine",
) -> go.Figure:
    """Crisp N x N interactive engineering grid matrix with per-cell ID, depth, slope, and status details."""
    n_rows = int(classified_df["row"].max()) + 1
    n_cols = int(classified_df["col"].max()) + 1
    row_labels = [chr(ord("A") + r) for r in range(n_rows)]
    col_labels = [str(c + 1) for c in range(n_cols)]

    z_mat = np.zeros((n_rows, n_cols), dtype=np.float32)
    text_mat = [["" for _ in range(n_cols)] for _ in range(n_rows)]
    hover_mat = [["" for _ in range(n_cols)] for _ in range(n_rows)]

    status_code = {"Safe": 0.15, "Caution": 0.45, "Depleted": 0.65, "Over-mined": 0.85, "Unsafe": 1.0}

    for _, z in classified_df.iterrows():
        r = int(z["row"])
        c = int(z["col"])
        max_d = float(z["max_drop_m"])
        slope = float(z["p90_slope_deg"])
        ext_kt = float(z["extracted_tonnes"]) / 1000.0
        rem_pct = float(z["pct_reserve_remaining"])
        st_name = str(z["status"])

        if metric_mode == "Max Excavated Depth (m)":
            z_mat[r, c] = max_d
            text_mat[r][c] = f"<b>{z['zone_id']}</b><br>-{max_d:.1f}m"
        elif metric_mode == "Bench Slope P90 (°)":
            z_mat[r, c] = slope
            text_mat[r][c] = f"<b>{z['zone_id']}</b><br>{slope:.1f}°"
        elif metric_mode == "% Reserve Remaining":
            z_mat[r, c] = rem_pct
            text_mat[r][c] = f"<b>{z['zone_id']}</b><br>{rem_pct:.0f}%"
        else:
            z_mat[r, c] = status_code.get(st_name, 0.15)
            tag = f"-{max_d:.0f}m" if max_d >= 1.0 else "0m"
            text_mat[r][c] = f"<b>{z['zone_id']}</b><br>{tag}<br>{slope:.0f}°"

        hover_mat[r][c] = (
            f"<b>Zone {z['zone_id']} — {st_name}</b><br>"
            f"Max Depth: -{max_d:.1f} m (Mean -{z['mean_drop_m']:.1f} m)<br>"
            f"Slope (P90): {slope:.1f}° (Mean {z['mean_slope_deg']:.1f}°)<br>"
            f"Extracted: {ext_kt:,.1f}k t / Limit {float(z['zone_limit_t'])/1000.0:,.1f}k t<br>"
            f"Reserve Left: {rem_pct:.1f}%<br>"
            f"Veg Lost: {z['veg_loss_ha']:.2f} ha ({z['veg_loss_pct']:.1f}%)<br>"
            f"Rule: {z['reason']}"
        )

    if metric_mode == "Max Excavated Depth (m)":
        cscale, ctitle, cmin, cmax = "Inferno", "Depth (m)", 0.0, max(5.0, float(z_mat.max()))
    elif metric_mode == "Bench Slope P90 (°)":
        cscale, ctitle, cmin, cmax = "RdYlGn_r", "Slope (°)", 0.0, 50.0
    elif metric_mode == "% Reserve Remaining":
        cscale, ctitle, cmin, cmax = "Viridis", "Reserve %", 0.0, 100.0
    else:
        cscale = [
            [0.00, "#065f46"], [0.30, "#10b981"],
            [0.35, "#ca8a04"], [0.55, "#eab308"],
            [0.60, "#ea580c"], [0.75, "#f97316"],
            [0.80, "#dc2626"], [1.00, "#991b1b"],
        ]
        ctitle, cmin, cmax = "Risk Level", 0.0, 1.0

    fig = go.Figure(
        data=go.Heatmap(
            z=z_mat,
            x=col_labels,
            y=row_labels,
            text=text_mat,
            texttemplate="%{text}",
            textfont=dict(size=10 if n_rows <= 10 else 8, color="#f8fafc"),
            customdata=hover_mat,
            hovertemplate="%{customdata}<extra></extra>",
            colorscale=cscale,
            zmin=cmin,
            zmax=cmax,
            xgap=3,
            ygap=3,
            colorbar=dict(title=ctitle, len=0.85),
        )
    )
    fig.update_layout(
        template="plotly_dark",
        title=f"Precision Zone Matrix ({n_rows}×{n_cols}) — {mine_name} · {metric_mode}",
        xaxis=dict(title="East → West Column", side="top", dtick=1),
        yaxis=dict(title="North → South Row", autorange="reversed", dtick=1),
        height=440 if n_rows <= 10 else 510,
        margin=dict(l=40, r=20, t=65, b=20),
        paper_bgcolor="#0b151a",
        plot_bgcolor="#060b0e",
    )
    return fig


def _quantize_rgb_surface(rgb_img: np.ndarray) -> tuple[np.ndarray, list[list[Any]], int]:
    """Quantize an RGB uint8 image into a crisp 256-color Plotly Surface colorscale."""
    pil_q = Image.fromarray(rgb_img).quantize(colors=256, method=Image.Quantize.MEDIANCUT)
    idx_arr = np.array(pil_q, dtype=np.float32)
    pal_raw = pil_q.getpalette() or [128, 128, 128] * 256
    n_colors = max(1, int(idx_arr.max()) + 1)
    cscale = []
    for i in range(n_colors):
        r, g, b = pal_raw[3 * i : 3 * i + 3]
        cscale.append([i / max(1, n_colors - 1), f"rgb({r},{g},{b})"])
    return idx_arr, cscale, max(1, n_colors - 1)


def _drape_safety_zones_rgb(
    rgb_after: np.ndarray,
    classified_df: pd.DataFrame,
    src_h: int,
    src_w: int,
    nh: int,
    nw: int,
) -> tuple[np.ndarray, np.ndarray]:
    """Tint 3D satellite RGB with Green/Yellow/Red zone safety colors and draw crisp grid borders."""
    tint_map = {
        "green": np.array([34.0, 197.0, 94.0], dtype=np.float32),
        "yellow": np.array([250.0, 204.0, 21.0], dtype=np.float32),
        "red": np.array([239.0, 68.0, 68.0], dtype=np.float32),
    }
    overlay_full = np.zeros((src_h, src_w, 3), dtype=np.float32)
    zone_labels_full = np.empty((src_h, src_w), dtype=object)
    zone_labels_full[:] = "Safe"
    grid_mask_full = np.zeros((src_h, src_w), dtype=bool)

    for _, z in classified_df.iterrows():
        y0, y1 = int(z["y0"]), int(z["y1"])
        x0, x1 = int(z["x0"]), int(z["x1"])
        col_rgb = tint_map.get(str(z["safety_color"]), tint_map["green"])
        overlay_full[y0:y1, x0:x1] = col_rgb
        zone_labels_full[y0:y1, x0:x1] = f"{z['zone_id']} ({z['status']})"
        grid_mask_full[y0 : min(src_h, y0 + 2), x0:x1] = True
        grid_mask_full[y0:y1, x0 : min(src_w, x0 + 2)] = True

    overlay_rs = cv2.resize(overlay_full, (nw, nh), interpolation=cv2.INTER_NEAREST)
    grid_rs = cv2.resize(grid_mask_full.astype(np.uint8), (nw, nh), interpolation=cv2.INTER_NEAREST) > 0

    # Resize object labels cleanly via index grid
    y_idx = np.clip((np.arange(nh) * (src_h / float(nh))).astype(int), 0, src_h - 1)
    x_idx = np.clip((np.arange(nw) * (src_w / float(nw))).astype(int), 0, src_w - 1)
    labels_rs = zone_labels_full[np.ix_(y_idx, x_idx)]

    # Keep underlying terrain brightness so 3D benches stay sculpted under Green/Yellow/Red colors
    base = rgb_after.astype(np.float32)
    lum = (0.299 * base[:, :, 0] + 0.587 * base[:, :, 1] + 0.114 * base[:, :, 2])[:, :, None]
    shade = np.clip(0.58 + 0.65 * (lum / 255.0), 0.45, 1.18)
    blended = np.clip(overlay_rs * 0.62 * shade + base * 0.38, 0.0, 255.0)
    blended[grid_rs] = np.clip(blended[grid_rs] * 0.42 + 18.0, 0.0, 255.0)
    return blended.astype(np.uint8), labels_rs


def _add_zone_depth_markers(
    traces: list[Any],
    classified_df: pd.DataFrame,
    dem_before_m: np.ndarray,
    dem_after_m: np.ndarray,
    pixel_res_m: float,
    src_h: int,
    src_w: int,
) -> None:
    """Plot vertical excavation depth plumb-lines & Green/Yellow/Red zone depth badges in 3D."""
    # Prioritize Red & Yellow zones with excavation, plus top excavated Green zones so every mine shows clear depth badges
    work = classified_df.copy()
    prio = {"red": 0, "yellow": 1, "green": 2}
    work["_p"] = work["safety_color"].map(lambda c: prio.get(c, 3))
    active = work[work["max_drop_m"] >= 1.0].sort_values(["_p", "max_drop_m"], ascending=[True, False])
    if active.empty:
        active = work.sort_values("max_drop_m", ascending=False)
    chosen = active.head(14)

    color_hex = {"green": "#22c55e", "yellow": "#facc15", "red": "#ef4444"}
    color_name = {"green": "Safe Zone", "yellow": "Caution Zone", "red": "Unsafe / Over-mined Zone"}

    rod_x, rod_y, rod_z = [], [], []
    by_color: dict[str, dict[str, list[Any]]] = {
        c: {"x": [], "y": [], "z": [], "text": [], "hover": []} for c in ("green", "yellow", "red")
    }

    for _, z in chosen.iterrows():
        rc = int(min(src_h - 1, max(0, round((float(z["y0"]) + float(z["y1"])) / 2.0))))
        cc = int(min(src_w - 1, max(0, round((float(z["x0"]) + float(z["x1"])) / 2.0))))
        x_m = cc * pixel_res_m
        y_m = (src_h - 1 - rc) * pixel_res_m
        z_top = float(dem_before_m[rc, cc])
        z_bot = float(dem_after_m[rc, cc])
        drop_val = max(float(z["mean_drop_m"]), max(0.0, z_top - z_bot))
        scol = str(z["safety_color"]) if str(z["safety_color"]) in by_color else "green"

        # Vertical depth drop line from original terrain down to excavated floor
        if z_top - z_bot >= 1.5:
            rod_x.extend([x_m, x_m, None])
            rod_y.extend([y_m, y_m, None])
            rod_z.extend([z_top + 1.5, z_bot, None])
            marker_z = z_top + 2.5
        else:
            marker_z = z_bot + 3.0

        by_color[scol]["x"].append(x_m)
        by_color[scol]["y"].append(y_m)
        by_color[scol]["z"].append(marker_z)
        by_color[scol]["text"].append(f"{z['zone_id']} (-{drop_val:.1f}m)")
        by_color[scol]["hover"].append(
            f"<b>Zone {z['zone_id']} · {z['status']}</b><br>"
            f"Max Drop Depth: {z['max_drop_m']:.1f} m (Mean {z['mean_drop_m']:.1f} m)<br>"
            f"Pre-Mining Elev: {z_top:.1f} m → Current: {z_bot:.1f} m<br>"
            f"Bench Slope (P90): {z['p90_slope_deg']:.1f}°<br>"
            f"Extracted: {z['extracted_tonnes']:,.0f} t"
        )

    if rod_x:
        traces.append(
            go.Scatter3d(
                x=rod_x, y=rod_y, z=rod_z,
                mode="lines",
                line=dict(color="rgba(248, 250, 252, 0.72)", width=3, dash="dot"),
                hoverinfo="skip",
                name="Cut Depth (Before → After)",
            )
        )

    for scol in ("green", "yellow", "red"):
        pts = by_color[scol]
        if not pts["x"]:
            continue
        traces.append(
            go.Scatter3d(
                x=pts["x"], y=pts["y"], z=pts["z"],
                mode="markers+text",
                marker=dict(
                    size=6,
                    color=color_hex[scol],
                    line=dict(color="#081014", width=1.5),
                ),
                text=pts["text"],
                textposition="top center",
                textfont=dict(size=10, color=color_hex[scol]),
                hovertext=pts["hover"],
                hoverinfo="text",
                name=color_name[scol],
            )
        )


def build_3d_mine_surface(
    dem_before_m: np.ndarray,
    dem_after_m: np.ndarray,
    sat_after_rgb: np.ndarray,
    pixel_res_m: float = 15.0,
    surface_mode: str = "Safety Zones (Green / Yellow / Red) + Depth (3D)",
    z_exag: float = 2.5,
    mine_name: str = "Selected Mine",
    camera_preset: str = "Pit Amphitheater (Close)",
    classified_df: pd.DataFrame | None = None,
    show_zone_markers: bool = True,
) -> go.Figure:
    """Interactive 3D Plotly surface mesh with Safe/Caution/Unsafe zone tinting & cut-depth rods."""
    max_dim = 180
    h, w = dem_after_m.shape
    if max(h, w) > max_dim:
        scale = max_dim / float(max(h, w))
        nh, nw = max(30, int(h * scale)), max(30, int(w * scale))
        dem_b = cv2.resize(dem_before_m, (nw, nh), interpolation=cv2.INTER_AREA)
        dem_a = cv2.resize(dem_after_m, (nw, nh), interpolation=cv2.INTER_AREA)
        rgb = cv2.resize(sat_after_rgb, (nw, nh), interpolation=cv2.INTER_AREA)
        eff_res = pixel_res_m / scale
    else:
        dem_b, dem_a, rgb = dem_before_m, dem_after_m, sat_after_rgb
        nh, nw = h, w
        eff_res = pixel_res_m

    xs_m = np.arange(nw, dtype=np.float32) * eff_res
    ys_m = np.arange(nh, dtype=np.float32) * eff_res
    dem_a_flip = np.flipud(dem_a)
    dem_b_flip = np.flipud(dem_b)
    rgb_flip = np.flipud(rgb)
    drop_flip = np.clip(dem_b_flip - dem_a_flip, 0.0, None)

    contours_cfg = dict(
        z=dict(show=True, usecolormap=False, color="rgba(255,255,255,0.16)", width=1, project_z=False)
    )
    traces: list[Any] = []

    if surface_mode == "Safety Zones (Green / Yellow / Red) + Depth (3D)" and classified_df is not None and not classified_df.empty:
        draped_rgb, zone_lbls = _drape_safety_zones_rgb(rgb, classified_df, h, w, nh, nw)
        draped_flip = np.flipud(draped_rgb)
        lbls_flip = np.flipud(zone_lbls)
        idx_arr, cscale, cmax_val = _quantize_rgb_surface(draped_flip)
        z_data = dem_a_flip
        hover_arr = np.dstack([drop_flip, lbls_flip])
        traces.append(
            go.Surface(
                x=xs_m, y=ys_m, z=z_data,
                surfacecolor=idx_arr,
                colorscale=cscale,
                cmin=0, cmax=cmax_val,
                showscale=False,
                contours=contours_cfg,
                lighting=dict(ambient=0.65, diffuse=0.88, specular=0.16, roughness=0.66),
                customdata=hover_arr,
                hovertemplate=(
                    "Zone: %{customdata[1]}<br>"
                    "Excavated Depth: %{customdata[0]:.1f} m<br>"
                    "Floor Elev: %{z:.1f} m (E:%{x:.0f}m, N:%{y:.0f}m)<extra></extra>"
                ),
                name="Safety-Tinted 3D Terrain",
            )
        )
    elif surface_mode == "Compare Before vs After (3D Ghost Overlay)":
        z_data = dem_a_flip
        traces.append(
            go.Surface(
                x=xs_m, y=ys_m, z=dem_a_flip,
                surfacecolor=drop_flip, colorscale="Inferno",
                colorbar=dict(title="Depth (m)", len=0.72),
                contours=contours_cfg,
                lighting=dict(ambient=0.58, diffuse=0.88, specular=0.25, roughness=0.55),
                customdata=drop_flip,
                hovertemplate="East: %{x:.0f}m<br>North: %{y:.0f}m<br>After Elev: %{z:.1f}m<br>Cut Depth: %{customdata:.1f}m<extra></extra>",
                name="Current Pit (After)",
            )
        )
        traces.append(
            go.Surface(
                x=xs_m, y=ys_m, z=dem_b_flip,
                colorscale=[[0, "rgba(56,189,248,0.45)"], [1, "rgba(165,243,252,0.55)"]],
                showscale=False, opacity=0.35,
                hovertemplate="Pre-Mining Elev: %{z:.1f}m<extra></extra>",
                name="Original Terrain (Before)",
            )
        )
    elif surface_mode == "Pre-Mining Terrain (DEM Before)":
        z_data = dem_b_flip
        traces.append(
            go.Surface(
                x=xs_m, y=ys_m, z=z_data,
                colorscale="Earth",
                colorbar=dict(title="Elev (m)", len=0.72),
                contours=contours_cfg,
                lighting=dict(ambient=0.58, diffuse=0.85, specular=0.22, roughness=0.6),
                hovertemplate="East: %{x:.0f}m<br>North: %{y:.0f}m<br>Elev (Before): %{z:.1f}m<extra></extra>",
            )
        )
    elif surface_mode == "Excavation Depth (m)":
        z_data = dem_a_flip
        traces.append(
            go.Surface(
                x=xs_m, y=ys_m, z=z_data,
                surfacecolor=drop_flip,
                colorscale="Inferno",
                colorbar=dict(title="Depth (m)", len=0.72),
                contours=contours_cfg,
                lighting=dict(ambient=0.58, diffuse=0.88, specular=0.25, roughness=0.55),
                customdata=drop_flip,
                hovertemplate="East: %{x:.0f}m<br>North: %{y:.0f}m<br>Elev: %{z:.1f}m<br>Cut Depth: %{customdata:.1f}m<extra></extra>",
            )
        )
    elif surface_mode == "Slope Stability (°)":
        gy, gx = np.gradient(dem_a_flip.astype(np.float32), eff_res)
        slope = np.degrees(np.arctan(np.hypot(gx, gy)))
        z_data = dem_a_flip
        traces.append(
            go.Surface(
                x=xs_m, y=ys_m, z=z_data,
                surfacecolor=slope,
                colorscale="RdYlGn_r",
                cmin=0, cmax=50,
                colorbar=dict(title="Slope (°)", len=0.72),
                contours=contours_cfg,
                lighting=dict(ambient=0.58, diffuse=0.85, specular=0.2, roughness=0.6),
                customdata=slope,
                hovertemplate="East: %{x:.0f}m<br>North: %{y:.0f}m<br>Elev: %{z:.1f}m<br>Slope: %{customdata:.1f}°<extra></extra>",
            )
        )
    else:  # Satellite True-Color Draped (256-color crisp quantization)
        idx_arr, cscale, cmax_val = _quantize_rgb_surface(rgb_flip)
        z_data = dem_a_flip
        traces.append(
            go.Surface(
                x=xs_m, y=ys_m, z=z_data,
                surfacecolor=idx_arr,
                colorscale=cscale,
                cmin=0, cmax=cmax_val,
                showscale=False,
                contours=contours_cfg,
                lighting=dict(ambient=0.65, diffuse=0.90, specular=0.16, roughness=0.68),
                customdata=drop_flip,
                hovertemplate="East: %{x:.0f}m<br>North: %{y:.0f}m<br>Elev: %{z:.1f}m<br>Cut Depth: %{customdata:.1f}m<extra></extra>",
            )
        )

    if show_zone_markers and classified_df is not None and not classified_df.empty and surface_mode != "Pre-Mining Terrain (DEM Before)":
        _add_zone_depth_markers(traces, classified_df, dem_before_m, dem_after_m, pixel_res_m, h, w)

    z_span = max(35.0, float(np.max(z_data) - np.min(z_data)))
    xy_span = max(float(xs_m[-1]), float(ys_m[-1]), 1.0)
    z_ratio = max(0.24, min(1.25, (z_span / xy_span) * float(z_exag) * 4.8))

    cameras = {
        "Pit Amphitheater (Close)": dict(eye=dict(x=1.02, y=-1.05, z=0.68), center=dict(x=0.0, y=0.0, z=-0.05)),
        "High Isometric Overview": dict(eye=dict(x=0.85, y=-0.95, z=1.18), center=dict(x=0.0, y=0.0, z=-0.03)),
        "Low-Angle Bench Inspection": dict(eye=dict(x=1.15, y=-0.42, z=0.38), center=dict(x=0.0, y=0.0, z=-0.06)),
    }
    cam = cameras.get(camera_preset, cameras["Pit Amphitheater (Close)"])

    fig = go.Figure(data=traces)
    fig.update_layout(
        template="plotly_dark",
        title=f"3D Terrain Model — {mine_name} ({surface_mode})",
        height=680,
        margin=dict(l=0, r=0, t=42, b=0),
        paper_bgcolor="#0b151a",
        legend=dict(
            orientation="h",
            yanchor="top",
            y=0.98,
            xanchor="left",
            x=0.01,
            bgcolor="rgba(8, 16, 20, 0.72)",
            bordercolor="#1e353d",
            borderwidth=1,
            font=dict(size=11),
        ),
        scene=dict(
            xaxis=dict(title="East-West (m)", backgroundcolor="#081014", gridcolor="#1e293b", showspikes=False),
            yaxis=dict(title="North-South (m)", backgroundcolor="#081014", gridcolor="#1e293b", showspikes=False),
            zaxis=dict(title="Elevation (m)", backgroundcolor="#081014", gridcolor="#1e293b", showspikes=False),
            aspectmode="manual",
            aspectratio=dict(x=1.0, y=float(ys_m[-1]) / xy_span, z=z_ratio),
            camera=cam,
        ),
    )
    return fig


def build_3d_cross_section(
    dem_before_m: np.ndarray,
    dem_after_m: np.ndarray,
    pixel_res_m: float = 15.0,
    row_frac: float = 0.5,
) -> go.Figure:
    """West-to-East terrain cross-section slice showing Pre-Mining vs Current Pit Floor."""
    h, w = dem_after_m.shape
    row_idx = min(h - 1, max(0, int(row_frac * (h - 1))))
    xs = np.arange(w, dtype=np.float32) * pixel_res_m
    prof_b = dem_before_m[row_idx, :]
    prof_a = dem_after_m[row_idx, :]

    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=xs, y=prof_b, mode="lines", name="DEM Before (Original Terrain)",
            line=dict(color="#38bdf8", width=2.2, dash="dash"),
        )
    )
    fig.add_trace(
        go.Scatter(
            x=xs, y=prof_a, mode="lines", name="DEM After (Current Excavated Pit)",
            fill="tonexty", fillcolor="rgba(249, 115, 22, 0.28)",
            line=dict(color="#f97316", width=2.6),
        )
    )
    diffs = np.maximum(0.0, prof_b - prof_a)
    max_idx = int(np.argmax(diffs))
    max_cut = float(diffs[max_idx])
    if max_cut >= 1.0:
        x_cut = float(xs[max_idx])
        fig.add_shape(
            type="line", x0=x_cut, x1=x_cut,
            y0=float(prof_a[max_idx]), y1=float(prof_b[max_idx]),
            line=dict(color="#facc15", width=2, dash="dot"),
        )
        fig.add_annotation(
            x=x_cut, y=(float(prof_a[max_idx]) + float(prof_b[max_idx])) / 2.0,
            text=f"Max Cut Depth: -{max_cut:.1f} m",
            showarrow=True, arrowhead=2, ax=42, ay=-18,
            bgcolor="rgba(15, 23, 42, 0.85)", bordercolor="#facc15",
            font=dict(color="#facc15", size=11),
        )
    fig.update_layout(
        template="plotly_dark",
        title=f"Terrain Cross-Section Profile (West → East at Row {row_idx + 1}/{h})",
        xaxis_title="Distance East (m)",
        yaxis_title="Elevation (m)",
        height=290,
        margin=dict(l=20, r=20, t=42, b=20),
        paper_bgcolor="#0b151a",
        plot_bgcolor="#081014",
        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1),
    )
    return fig


def chart_extraction_by_zone(classified_df: pd.DataFrame) -> go.Figure:
    top = classified_df.sort_values("extracted_tonnes", ascending=False).head(15)
    fig = px.bar(
        top,
        x="zone_id",
        y="extracted_tonnes",
        color="status",
        color_discrete_map={
            "Safe": "#10b981",
            "Caution": "#eab308",
            "Depleted": "#f59e0b",
            "Over-mined": "#ef4444",
            "Unsafe": "#dc2626",
        },
        title="Top Zones by Extracted Tonnes",
        labels={"zone_id": "Zone", "extracted_tonnes": "Extracted (tonnes)"},
    )
    fig.update_layout(
        template="plotly_dark",
        height=340,
        margin=dict(l=20, r=20, t=45, b=20),
        paper_bgcolor="#0b151a",
        plot_bgcolor="#081014",
    )
    return fig


def chart_veg_loss_by_zone(classified_df: pd.DataFrame) -> go.Figure:
    top = classified_df.sort_values("veg_loss_ha", ascending=False).head(15)
    fig = px.bar(
        top,
        x="zone_id",
        y="veg_loss_ha",
        color="veg_loss_pct",
        color_continuous_scale="YlOrRd",
        title="Top Zones by Vegetation Lost (ha)",
        labels={"zone_id": "Zone", "veg_loss_ha": "Area Lost (ha)", "veg_loss_pct": "% Lost"},
    )
    fig.update_layout(
        template="plotly_dark",
        height=340,
        margin=dict(l=20, r=20, t=45, b=20),
        paper_bgcolor="#0b151a",
        plot_bgcolor="#081014",
    )
    return fig


def chart_ndvi_canopy_shift(
    index_before: np.ndarray,
    index_after: np.ndarray,
    pixel_res_m: float,
    mine_name: str,
    is_true_ndvi: bool = True,
) -> go.Figure:
    """Interactive spatial heatmap of NDVI / canopy health change across the mine lease."""
    h, w = index_after.shape
    step = max(1, max(h, w) // 120)
    delta = (index_after[::step, ::step] - index_before[::step, ::step]).astype(np.float32)
    b_sub = index_before[::step, ::step].astype(np.float32)
    a_sub = index_after[::step, ::step].astype(np.float32)
    xs_m = np.arange(delta.shape[1], dtype=np.float32) * (pixel_res_m * step)
    ys_m = np.arange(delta.shape[0], dtype=np.float32) * (pixel_res_m * step)
    lbl = "NDVI" if is_true_ndvi else "Greenness (ExG)"

    custom = np.dstack([np.flipud(b_sub), np.flipud(a_sub)])
    fig = go.Figure(
        data=go.Heatmap(
            x=xs_m,
            y=ys_m,
            z=np.flipud(delta),
            customdata=custom,
            colorscale=[
                [0.00, "#991b1b"],
                [0.25, "#ef4444"],
                [0.44, "#f59e0b"],
                [0.54, "#1e293b"],
                [0.75, "#10b981"],
                [1.00, "#059669"],
            ],
            zmin=-0.55 if is_true_ndvi else -0.35,
            zmax=0.30 if is_true_ndvi else 0.25,
            colorbar=dict(title=f"Δ {lbl}", len=0.85),
            hovertemplate=(
                f"East: %{{x:.0f}}m · North: %{{y:.0f}}m<br>"
                f"<b>{lbl} Change: %{{z:+.2f}}</b><br>"
                f"Before: %{{customdata[0]:.2f}} → After: %{{customdata[1]:.2f}}<extra></extra>"
            ),
        )
    )
    fig.update_layout(
        template="plotly_dark",
        title=f"Canopy Health Shift Map (Δ {lbl}) — {mine_name}",
        xaxis_title="East-West (m)",
        yaxis_title="North-South (m)",
        height=390,
        margin=dict(l=45, r=20, t=45, b=35),
        paper_bgcolor="#0b151a",
        plot_bgcolor="#060b0e",
    )
    return fig


def chart_tree_compliance_budget(
    trees_lost_est: int,
    trees_permitted_cut: int,
    replanting_required: int,
    veg_before_ha: float,
    veg_after_ha: float,
    area_lost_ha: float,
) -> go.Figure:
    """Compare permitted felling vs estimated trees lost vs compensatory replanting target & forest balance."""
    from plotly.subplots import make_subplots

    fig = make_subplots(
        rows=1,
        cols=2,
        column_widths=[0.54, 0.46],
        horizontal_spacing=0.18,
        specs=[[{"type": "xy"}, {"type": "domain"}]],
        subplot_titles=("Trees vs Permit", "Canopy Split (ha)"),
    )
    cats = ["Permitted", "Lost", "Replant"]
    vals = [int(trees_permitted_cut), int(trees_lost_est), int(replanting_required)]
    cols = ["#38bdf8", "#ef4444" if trees_lost_est > trees_permitted_cut else "#f59e0b", "#22c55e"]
    fig.add_trace(
        go.Bar(
            x=cats,
            y=vals,
            marker_color=cols,
            text=[f"{v/1000:.1f}k" if v >= 1000 else str(v) for v in vals],
            textposition="auto",
            showlegend=False,
        ),
        row=1,
        col=1,
    )
    intact_ha = max(0.0, float(veg_after_ha))
    cleared_ha = max(0.0, float(area_lost_ha))
    fig.add_trace(
        go.Pie(
            labels=["Remaining Forest", "Cleared Land"],
            values=[intact_ha, cleared_ha],
            hole=0.55,
            marker=dict(colors=["#10b981", "#ef4444"], line=dict(color="#081014", width=2)),
            textinfo="percent",
            textposition="inside",
            showlegend=True,
        ),
        row=1,
        col=2,
    )
    fig.update_layout(
        template="plotly_dark",
        height=390,
        margin=dict(l=30, r=15, t=48, b=36),
        paper_bgcolor="#0b151a",
        plot_bgcolor="#081014",
        legend=dict(orientation="h", yanchor="top", y=-0.06, xanchor="right", x=1.0, font=dict(size=10)),
    )
    return fig


def chart_replanting_sites(replant_df: pd.DataFrame) -> go.Figure:
    """Horizontal bar allocation of compensatory saplings across safe open mine zones."""
    if replant_df.empty:
        fig = go.Figure()
        fig.update_layout(template="plotly_dark", title="No Replanting Allocation Needed", height=320, paper_bgcolor="#0b151a")
        return fig
    df_s = replant_df.sort_values("trees_to_plant", ascending=True)
    fig = go.Figure(
        go.Bar(
            x=df_s["trees_to_plant"],
            y=df_s["zone_id"],
            orientation="h",
            marker=dict(
                color=df_s["veg_cover_pct"],
                colorscale=[[0.0, "#22c55e"], [1.0, "#0284c7"]],
                line=dict(color="#052e16", width=1),
            ),
            text=[f"{t:,} saplings ({v:.0f}% cover · {s:.1f}°)" for t, v, s in zip(df_s["trees_to_plant"], df_s["veg_cover_pct"], df_s["slope_deg"])],
            textposition="auto",
            hovertemplate="Zone %{y}<br>Saplings: %{x:,}<extra></extra>",
        )
    )
    fig.update_layout(
        template="plotly_dark",
        title="Priority Replanting Allocation Across Safe Low-Canopy Zones",
        xaxis_title="Native Saplings to Plant",
        yaxis_title="Safe Zone ID",
        height=330,
        margin=dict(l=45, r=20, t=45, b=35),
        paper_bgcolor="#0b151a",
        plot_bgcolor="#081014",
    )
    return fig
