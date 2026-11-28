"""API routes for creating, listing, measuring, and serving shaped HLS experiments."""

from __future__ import annotations

import asyncio
import hashlib
import random
import time
from email.utils import formatdate
from pathlib import Path
from typing import Any, AsyncIterator, Dict, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from fastapi.responses import Response, StreamingResponse

from ..config import Settings, get_settings
from ..modules.experiments import (
    CreateExperimentRequest,
    ExperimentListResponse,
    ExperimentMeasurementsRequest,
    ExperimentResponse,
    ExperimentService,
    NetworkConfigureRequest,
    NetworkProfile,
)
from ..modules.experiments.service import _effective_throughput_kbps
from ..storage import (
    PLAYLIST_CACHE_CONTROL,
    PLAYLIST_MIME_TYPE,
    SEGMENT_CACHE_CONTROL,
    SEGMENT_MIME_TYPE,
    MediaDeliveryStorage,
)
from ..storage.media_storage import _parse_byte_range

router = APIRouter(tags=["experiments"])

_THROTTLE_CHUNK_SIZE = 16 * 1024  # 16 KB chunks for smooth HTTP bandwidth shaping


def get_experiment_service(settings: Settings = Depends(get_settings)) -> ExperimentService:
    """Dependency provider for ExperimentService."""
    return ExperimentService(settings=settings)


def get_media_storage(settings: Settings = Depends(get_settings)) -> MediaDeliveryStorage:
    """Dependency provider for scoped HLS MediaDeliveryStorage."""
    return MediaDeliveryStorage(storage_dir=settings.storage_dir)


async def _iter_throttled_file_range(
    file_path: Path,
    start: int,
    length: int,
    effective_kbps: float,
    latency_ms: float,
    packet_loss_pct: float,
) -> AsyncIterator[bytes]:
    """Stream a byte range asynchronously with simulated latency, bandwidth pacing, and loss delay."""
    if latency_ms > 0:
        await asyncio.sleep(latency_ms / 1000.0)

    # Simulate TCP retransmission stall when packet loss is configured
    if packet_loss_pct > 0 and random.random() < min(0.9, packet_loss_pct / 100.0):
        stall_s = max(0.05, (latency_ms / 1000.0) * 1.5)
        await asyncio.sleep(min(stall_s, 1.5))

    bytes_per_sec = max(12500.0, (effective_kbps * 1000.0) / 8.0)
    started_at = time.monotonic()
    sent_bytes = 0
    remaining = length

    with open(file_path, "rb") as handle:
        handle.seek(start)
        while remaining > 0:
            chunk = handle.read(min(_THROTTLE_CHUNK_SIZE, remaining))
            if not chunk:
                break
            remaining -= len(chunk)
            sent_bytes += len(chunk)

            # Skip pacing overhead for very high bandwidth (>= 100 Mbps)
            if effective_kbps < 100000.0:
                expected_elapsed = sent_bytes / bytes_per_sec
                actual_elapsed = time.monotonic() - started_at
                sleep_for = expected_elapsed - actual_elapsed
                if sleep_for > 0.002:
                    await asyncio.sleep(sleep_for)

            yield chunk


def _build_throttled_segment_response(
    file_path: Path,
    method: str,
    range_header: Optional[str],
    profile: NetworkProfile,
) -> Response:
    """Build a byte-range-capable segment response shaped by the experiment's network profile."""
    stat = file_path.stat()
    file_size = stat.st_size
    last_modified = formatdate(stat.st_mtime, usegmt=True)
    etag_seed = f"{stat.st_mtime_ns}:{file_size}:{file_path.name}".encode("utf-8")
    etag = f'"{hashlib.sha256(etag_seed).hexdigest()[:16]}"'

    headers = {
        "Accept-Ranges": "bytes",
        "Cache-Control": "no-store, must-revalidate",
        "ETag": etag,
        "Last-Modified": last_modified,
        "X-Content-Type-Options": "nosniff",
        "X-StreamWise-Shaped-Bandwidth-Mbps": str(profile.bandwidthMbps),
    }

    if range_header:
        start, end = _parse_byte_range(range_header, file_size)
        length = end - start + 1
        headers["Content-Range"] = f"bytes {start}-{end}/{file_size}"
        headers["Content-Length"] = str(length)
        status_code = status.HTTP_206_PARTIAL_CONTENT
    else:
        start, length = 0, file_size
        headers["Content-Length"] = str(file_size)
        status_code = status.HTTP_200_OK

    if method.upper() == "HEAD":
        return Response(status_code=status_code, headers=headers, media_type=SEGMENT_MIME_TYPE)

    effective_kbps = _effective_throughput_kbps(profile)
    return StreamingResponse(
        _iter_throttled_file_range(
            file_path=file_path,
            start=start,
            length=length,
            effective_kbps=effective_kbps,
            latency_ms=profile.latencyMs,
            packet_loss_pct=profile.packetLossPct,
        ),
        status_code=status_code,
        headers=headers,
        media_type=SEGMENT_MIME_TYPE,
    )


@router.post(
    "/api/experiments",
    response_model=ExperimentResponse,
    summary="Create and prepare a streaming experiment",
)
def create_experiment(
    payload: CreateExperimentRequest,
    service: ExperimentService = Depends(get_experiment_service),
) -> ExperimentResponse:
    """Create a persisted experiment with initial segment decisions and HLS delivery URL."""
    return service.create_experiment(payload)


@router.get(
    "/api/experiments",
    response_model=ExperimentListResponse,
    summary="List saved streaming experiments",
)
def list_experiments(
    service: ExperimentService = Depends(get_experiment_service),
) -> ExperimentListResponse:
    """List persisted experiments sorted newest-first."""
    return service.list_experiments()


@router.get(
    "/api/experiments/{experiment_id}",
    response_model=ExperimentResponse,
    summary="Get a single streaming experiment",
)
def get_experiment(
    experiment_id: str,
    service: ExperimentService = Depends(get_experiment_service),
) -> ExperimentResponse:
    """Retrieve a persisted experiment, its segment intelligence, and measured metrics."""
    return service.get_experiment(experiment_id)


@router.post(
    "/api/experiments/{experiment_id}/measurements",
    response_model=ExperimentResponse,
    summary="Record real player telemetry and QoE measurements",
)
def record_experiment_measurements(
    experiment_id: str,
    payload: ExperimentMeasurementsRequest,
    service: ExperimentService = Depends(get_experiment_service),
) -> ExperimentResponse:
    """Persist real playback telemetry and segment download events measured by the player."""
    return service.record_measurements(experiment_id, payload)


@router.get(
    "/api/decisions",
    summary="Get segment intelligence and rendition decisions for an experiment",
)
def get_decisions_for_experiment(
    experiment_id: str = Query(..., description="Experiment ID"),
    service: ExperimentService = Depends(get_experiment_service),
) -> Dict[str, Any]:
    """Return per-segment content analysis and ABR decisions for an experiment."""
    exp = service.get_experiment(experiment_id)
    return {
        "experiment_id": exp.id,
        "video_id": exp.video_id,
        "algorithm": exp.algorithm,
        "viewer_mode": exp.viewer_mode,
        "decisions": exp.decisions,
        "adapted_segments": exp.adapted_segments,
        "decision_summary": exp.decision_summary.model_dump() if exp.decision_summary else None,
    }


@router.get(
    "/api/metrics",
    summary="Get measured playback QoE metrics for an experiment",
)
def get_metrics_for_experiment(
    experiment_id: str = Query(..., description="Experiment ID"),
    service: ExperimentService = Depends(get_experiment_service),
) -> Dict[str, Any]:
    """Return measured playback metrics and segment events for an experiment."""
    exp = service.get_experiment(experiment_id)
    return {
        "experiment_id": exp.id,
        "name": exp.name,
        "status": exp.status,
        "algorithm": exp.algorithm,
        "network_profile": exp.network_profile.model_dump(),
        "metrics": exp.metrics.model_dump() if exp.metrics else None,
        "segment_events": [ev.model_dump() for ev in exp.segment_events],
    }


@router.post(
    "/api/network/configure",
    summary="Configure or update network shaping parameters",
)
def configure_network(
    payload: NetworkConfigureRequest,
    service: ExperimentService = Depends(get_experiment_service),
) -> Dict[str, Any]:
    """Validate and optionally apply network shaping settings to an existing experiment."""
    profile = NetworkProfile(
        name=payload.name,
        bandwidthMbps=payload.bandwidthMbps,
        latencyMs=payload.latencyMs,
        packetLossPct=payload.packetLossPct,
    )
    effective_kbps = _effective_throughput_kbps(profile)
    if payload.experiment_id:
        updated = service.update_network_profile(payload.experiment_id, profile)
        return {
            "status": "applied",
            "experiment_id": updated.id,
            "network_profile": updated.network_profile.model_dump(),
            "effective_throughput_kbps": effective_kbps,
        }
    return {
        "status": "configured",
        "network_profile": profile.model_dump(),
        "effective_throughput_kbps": effective_kbps,
    }


@router.get("/api/experiments/{experiment_id}/hls/master.m3u8")
@router.head("/api/experiments/{experiment_id}/hls/master.m3u8", include_in_schema=False)
async def serve_experiment_master_playlist(
    experiment_id: str,
    request: Request,
    range_header: str | None = Header(default=None, alias="Range"),
    service: ExperimentService = Depends(get_experiment_service),
    storage: MediaDeliveryStorage = Depends(get_media_storage),
) -> Response:
    """Serve master.m3u8 for an experiment with configured network latency."""
    exp = service.get_experiment(experiment_id)
    if not exp.video_id:
        raise HTTPException(status_code=404, detail="Experiment does not reference an uploaded StreamWise video.")
    if exp.network_profile.latencyMs > 0 and request.method.upper() != "HEAD":
        await asyncio.sleep(min(exp.network_profile.latencyMs, 2000.0) / 1000.0)
    master_path, raw_bytes = storage.resolve_master_playlist(exp.video_id)
    return storage.build_media_response(
        file_path=master_path,
        media_type=PLAYLIST_MIME_TYPE,
        cache_control=PLAYLIST_CACHE_CONTROL,
        method=request.method,
        range_header=range_header,
        inline_bytes=raw_bytes,
    )


@router.get("/api/experiments/{experiment_id}/hls/{rendition}/playlist.m3u8")
@router.head("/api/experiments/{experiment_id}/hls/{rendition}/playlist.m3u8", include_in_schema=False)
async def serve_experiment_rendition_playlist(
    experiment_id: str,
    rendition: str,
    request: Request,
    range_header: str | None = Header(default=None, alias="Range"),
    service: ExperimentService = Depends(get_experiment_service),
    storage: MediaDeliveryStorage = Depends(get_media_storage),
) -> Response:
    """Serve rendition playlist.m3u8 for an experiment with configured network latency."""
    exp = service.get_experiment(experiment_id)
    if not exp.video_id:
        raise HTTPException(status_code=404, detail="Experiment does not reference an uploaded StreamWise video.")
    if exp.network_profile.latencyMs > 0 and request.method.upper() != "HEAD":
        await asyncio.sleep(min(exp.network_profile.latencyMs, 2000.0) / 1000.0)
    playlist_path, raw_bytes = storage.resolve_rendition_playlist(exp.video_id, rendition)
    return storage.build_media_response(
        file_path=playlist_path,
        media_type=PLAYLIST_MIME_TYPE,
        cache_control=PLAYLIST_CACHE_CONTROL,
        method=request.method,
        range_header=range_header,
        inline_bytes=raw_bytes,
    )


@router.get("/api/experiments/{experiment_id}/hls/{rendition}/{segment_name}")
@router.head("/api/experiments/{experiment_id}/hls/{rendition}/{segment_name}", include_in_schema=False)
def serve_experiment_hls_segment(
    experiment_id: str,
    rendition: str,
    segment_name: str,
    request: Request,
    range_header: str | None = Header(default=None, alias="Range"),
    service: ExperimentService = Depends(get_experiment_service),
    storage: MediaDeliveryStorage = Depends(get_media_storage),
) -> Response:
    """Serve a network-shaped MPEG-TS segment for an experiment."""
    exp = service.get_experiment(experiment_id)
    if not exp.video_id:
        raise HTTPException(status_code=404, detail="Experiment does not reference an uploaded StreamWise video.")
    segment_path = storage.resolve_segment(exp.video_id, rendition, segment_name)
    return _build_throttled_segment_response(
        file_path=segment_path,
        method=request.method,
        range_header=range_header,
        profile=exp.network_profile,
    )
