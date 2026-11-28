"""Service layer for creating, persisting, and measuring streaming experiments."""

from __future__ import annotations

import json
import os
import re
import tempfile
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from fastapi import HTTPException, status

from ...config.settings import Settings, resolve_storage_directory
from ..content_analysis import AnalysisConfig, ContentAnalyzer
from ..decision_engine.models import (
    DecisionConfig,
    NetworkState,
    PlayerState,
    PreferenceMode,
    ViewerPreferences,
    as_json,
)
from ..decision_engine.service import DecisionService
from ..integration import ContentDecisionAdapter, IntegrationAdapterError
from ..video_processing.service import (
    load_hls_status,
    resolve_processed_directory,
    validate_video_id,
)
from .schemas import (
    CreateExperimentRequest,
    ExperimentDecisionSummary,
    ExperimentListResponse,
    ExperimentMeasurementsRequest,
    ExperimentResponse,
    MeasuredMetrics,
    NetworkProfile,
)

_EXPERIMENT_ID_RE = re.compile(r"^exp_[a-f0-9]{12,32}$")


def validate_experiment_id(experiment_id: str) -> str:
    """Validate experiment_id format to prevent path traversal."""
    cleaned = (experiment_id or "").strip()
    if not _EXPERIMENT_ID_RE.match(cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid experiment_id format.",
        )
    return cleaned


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _effective_throughput_kbps(profile: NetworkProfile) -> float:
    """Compute effective throughput kbps accounting for packet loss degradation."""
    raw_kbps = profile.bandwidthMbps * 1000.0
    # Packet loss degrades TCP/HTTP throughput conservatively (up to 65% cap)
    loss_factor = max(0.35, 1.0 - (profile.packetLossPct * 0.04))
    # High latency slightly reduces HTTP request turnaround efficiency
    latency_factor = max(0.70, 1.0 - (profile.latencyMs / 2500.0))
    return round(max(100.0, raw_kbps * loss_factor * latency_factor), 2)


def _compute_measured_qoe(metrics: MeasuredMetrics) -> Optional[float]:
    """Compute a deterministic QoE score (0-100) strictly from measured playback metrics."""
    if metrics.segments_loaded <= 0 and metrics.playback_duration_s <= 0:
        return None

    # Base quality score from measured average bitrate (normalized around 2500 kbps)
    bitrate_score = min(100.0, (metrics.avg_bitrate_kbps / 2500.0) * 85.0)
    if metrics.avg_bitrate_kbps > 0:
        bitrate_score = max(35.0, bitrate_score)

    rebuffer_penalty = (metrics.rebuffer_count * 8.0) + (metrics.rebuffer_duration_s * 5.0)
    switch_penalty = metrics.quality_switches * 2.5
    qoe = max(0.0, min(100.0, bitrate_score - rebuffer_penalty - switch_penalty))
    return round(qoe, 1)


def _conventional_decisions(
    adapted_segments: List[Dict[str, Any]],
    effective_kbps: float,
    safety_margin: float = 0.8,
) -> Tuple[List[Dict[str, Any]], ExperimentDecisionSummary]:
    """Select per-segment renditions using throughput-only conventional ABR logic."""
    safe_budget_kbps = effective_kbps * safety_margin
    decisions: List[Dict[str, Any]] = []
    used_kbit = 0.0
    total_duration = 0.0

    for seg in adapted_segments:
        renditions = seg.get("renditions") or []
        if not renditions:
            continue
        sorted_r = sorted(renditions, key=lambda r: float(r.get("bitrate_kbps", 0.0)))
        chosen = sorted_r[0]
        for r in sorted_r:
            if float(r.get("bitrate_kbps", 0.0)) <= safe_budget_kbps:
                chosen = r

        dur = float(seg.get("duration_s", 4.0) or 4.0)
        bitrate = float(chosen.get("bitrate_kbps", 0.0))
        used_kbit += bitrate * dur
        total_duration += dur
        decisions.append(
            {
                "segment_id": seg["segment_id"],
                "rendition_id": chosen["id"],
                "bitrate_kbps": bitrate,
                "priority_score": None,
                "utility": None,
                "explanation": {
                    "human": (
                        f"Conventional throughput ABR chose {chosen['id']} ({round(bitrate)} kbps) "
                        f"within {round(safe_budget_kbps)} kbps safe throughput ceiling (ignores content importance)."
                    ),
                    "reason": "throughput_only",
                },
            }
        )

    summary = ExperimentDecisionSummary(
        window_budget_kbit=round(safe_budget_kbps * total_duration, 2),
        used_kbit=round(used_kbit, 2),
        predicted_min_buffer_s=None,
        constraints_binding=["bandwidth"] if used_kbit >= safe_budget_kbps * total_duration else [],
        effective_throughput_kbps=effective_kbps,
    )
    return decisions, summary


class ExperimentService:
    """Manages experiment lifecycle, decision generation, and measured QoE persistence."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.storage_dir = resolve_storage_directory(settings.storage_dir)
        self.experiments_dir = self.storage_dir / "experiments"
        self.experiments_dir.mkdir(parents=True, exist_ok=True)
        self.decision_service = DecisionService()
        self.adapter = ContentDecisionAdapter()

    def _experiment_path(self, experiment_id: str) -> Path:
        canonical = validate_experiment_id(experiment_id)
        path = (self.experiments_dir / f"{canonical}.json").resolve()
        if not path.is_relative_to(self.experiments_dir.resolve()):
            raise HTTPException(status_code=400, detail="Invalid experiment path.")
        return path

    def _write_experiment(self, experiment: ExperimentResponse) -> ExperimentResponse:
        target = self._experiment_path(experiment.id)
        payload = experiment.model_dump_json(indent=2)
        fd, tmp_name = tempfile.mkstemp(prefix=f"{experiment.id}.", suffix=".tmp", dir=str(self.experiments_dir))
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                handle.write(payload)
            os.replace(tmp_name, target)
        finally:
            if os.path.exists(tmp_name):
                try:
                    os.unlink(tmp_name)
                except OSError:
                    pass
        return experiment

    def _build_analyzer(self) -> ContentAnalyzer:
        base_config = AnalysisConfig()
        config = base_config.model_copy(
            update={
                "storage_dir": self.storage_dir,
                "ffmpeg_path": self.settings.ffmpeg_path or base_config.ffmpeg_path,
                "ffprobe_path": self.settings.ffprobe_path or base_config.ffprobe_path,
                "tesseract_cmd": self.settings.tesseract_cmd or base_config.tesseract_cmd,
            }
        )
        return ContentAnalyzer(config=config)

    def create_experiment(self, payload: CreateExperimentRequest) -> ExperimentResponse:
        """Create and persist an experiment, computing initial segment decisions when video_id is available."""
        exp_id = f"exp_{uuid.uuid4().hex[:16]}"
        now = _utc_now_iso()

        video_id: Optional[str] = None
        manifest_url: Optional[str] = None
        decisions: List[Dict[str, Any]] = []
        adapted_segments: List[Dict[str, Any]] = []
        decision_summary: Optional[ExperimentDecisionSummary] = None
        notes: Optional[str] = None

        effective_kbps = _effective_throughput_kbps(payload.network_profile)

        raw_video_id = payload.source.video_id
        if payload.source.type in {"uploaded", "local_preview"}:
            if not raw_video_id:
                raise HTTPException(
                    status_code=422,
                    detail="video_id is required for uploaded video experiments. Upload, transcode, and package the video first.",
                )
            video_id = validate_video_id(raw_video_id)
            processed_dir = resolve_processed_directory(self.settings.storage_dir)
            hls_response = load_hls_status(processed_dir, video_id)
            if hls_response is None:
                raise HTTPException(
                    status_code=404,
                    detail=f"HLS packaging metadata not found for video '{video_id}'. Run POST /api/videos/{video_id}/hls first.",
                )
            if hls_response.status == "failed" or not hls_response.master_playlist_url:
                reasons = "; ".join(f"{f.rendition}: {f.error}" for f in hls_response.failed_renditions)
                raise HTTPException(
                    status_code=422,
                    detail=f"HLS packaging failed for video '{video_id}' ({reasons or 'no master playlist generated'}).",
                )

            # Route HLS playback through experiment-scoped endpoint for real network shaping
            manifest_url = f"/api/experiments/{exp_id}/hls/master.m3u8"

            analyzer = self._build_analyzer()
            try:
                analysis_result = analyzer.load_metadata(video_id=video_id)
            except FileNotFoundError as exc:
                raise HTTPException(
                    status_code=404,
                    detail=f"Content analysis metadata not found for video '{video_id}'. Run POST /analysis/analyze/{video_id} first.",
                ) from exc
            except (json.JSONDecodeError, ValueError) as exc:
                raise HTTPException(
                    status_code=422,
                    detail=f"Invalid content analysis metadata for video '{video_id}': {exc}",
                ) from exc

            network_state = NetworkState(
                throughput_estimate_kbps=effective_kbps,
                safety_margin=0.8,
            )
            player_state = PlayerState(
                buffer_s=10.0,
                min_buffer_s=5.0,
                max_buffer_s=30.0,
            )
            viewer_prefs = ViewerPreferences(mode=PreferenceMode(payload.viewer_mode))

            try:
                adaptation = self.adapter.adapt(
                    analysis=analysis_result,
                    hls=hls_response,
                    network=network_state,
                    player=player_state,
                    viewer=viewer_prefs,
                    config=DecisionConfig(),
                )
            except IntegrationAdapterError as exc:
                raise HTTPException(status_code=422, detail=str(exc)) from exc

            adapted_segments = [as_json(seg) for seg in adaptation.adapted_segments]

            if payload.algorithm == "streamwise":
                decision_resp = self.decision_service.decide(adaptation.decision_request)
                resp_json = as_json(decision_resp)
                decisions = resp_json.get("decisions", [])
                decision_summary = ExperimentDecisionSummary(
                    window_budget_kbit=resp_json.get("window_budget_kbit"),
                    used_kbit=resp_json.get("used_kbit"),
                    predicted_min_buffer_s=resp_json.get("predicted_min_buffer_s"),
                    constraints_binding=resp_json.get("constraints_binding", []),
                    effective_throughput_kbps=effective_kbps,
                )
            else:
                decisions, decision_summary = _conventional_decisions(
                    adapted_segments=adapted_segments,
                    effective_kbps=effective_kbps,
                )

            exp_status = "ready"
        else:
            # External HLS manifest URL experiment
            if not payload.source.manifest_url:
                raise HTTPException(
                    status_code=422,
                    detail="manifest_url is required when source.type is 'hls'.",
                )
            manifest_url = payload.source.manifest_url
            exp_status = "ready"
            decision_summary = ExperimentDecisionSummary(effective_throughput_kbps=effective_kbps)
            notes = (
                "External HLS source: playback telemetry and QoE metrics are measured directly by the browser player. "
                "Segment content analysis applies to uploaded StreamWise videos."
            )

        experiment = ExperimentResponse(
            id=exp_id,
            name=payload.name.strip(),
            status=exp_status,
            created_at=now,
            updated_at=now,
            video_id=video_id,
            manifest_url=manifest_url,
            source=payload.source,
            algorithm=payload.algorithm,
            viewer_mode=payload.viewer_mode,
            network_profile=payload.network_profile,
            decisions=decisions,
            adapted_segments=adapted_segments,
            decision_summary=decision_summary,
            metrics=None,
            segment_events=[],
            notes=notes,
        )
        return self._write_experiment(experiment)

    def get_experiment(self, experiment_id: str) -> ExperimentResponse:
        """Load an experiment by ID."""
        path = self._experiment_path(experiment_id)
        if not path.exists() or not path.is_file():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Experiment '{experiment_id}' not found.",
            )
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
            return ExperimentResponse.model_validate(raw)
        except (json.JSONDecodeError, ValueError) as exc:
            raise HTTPException(
                status_code=422,
                detail=f"Corrupted experiment file '{experiment_id}': {exc}",
            ) from exc

    def list_experiments(self) -> ExperimentListResponse:
        """List all persisted experiments sorted newest-first."""
        items: List[ExperimentResponse] = []
        if self.experiments_dir.exists():
            for entry in self.experiments_dir.glob("exp_*.json"):
                try:
                    raw = json.loads(entry.read_text(encoding="utf-8"))
                    items.append(ExperimentResponse.model_validate(raw))
                except Exception:
                    continue
        items.sort(key=lambda item: item.created_at, reverse=True)
        return ExperimentListResponse(experiments=items, total=len(items))

    def record_measurements(
        self,
        experiment_id: str,
        payload: ExperimentMeasurementsRequest,
    ) -> ExperimentResponse:
        """Persist real measured playback metrics and segment events for an experiment."""
        experiment = self.get_experiment(experiment_id)
        metrics = payload.player_metrics.model_copy()
        if metrics.qoe_score is None:
            metrics.qoe_score = _compute_measured_qoe(metrics)
        if not metrics.measured_at:
            metrics.measured_at = _utc_now_iso()

        updated = experiment.model_copy(
            update={
                "status": payload.status,
                "updated_at": _utc_now_iso(),
                "metrics": metrics,
                "segment_events": payload.segment_events or experiment.segment_events,
                "decisions": payload.decisions if payload.decisions is not None else experiment.decisions,
            }
        )
        return self._write_experiment(updated)

    def update_network_profile(
        self,
        experiment_id: str,
        profile: NetworkProfile,
    ) -> ExperimentResponse:
        """Update the network shaping profile attached to an experiment."""
        experiment = self.get_experiment(experiment_id)
        effective_kbps = _effective_throughput_kbps(profile)
        summary = (
            experiment.decision_summary.model_copy(update={"effective_throughput_kbps": effective_kbps})
            if experiment.decision_summary is not None
            else ExperimentDecisionSummary(effective_throughput_kbps=effective_kbps)
        )
        updated = experiment.model_copy(
            update={
                "network_profile": profile,
                "decision_summary": summary,
                "updated_at": _utc_now_iso(),
            }
        )
        return self._write_experiment(updated)
