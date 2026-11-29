"""Pydantic schemas for streaming experiment setup, execution, and measured QoE results."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class NetworkProfile(BaseModel):
    """Target network shaping configuration for an experiment."""

    name: str = Field(default="Stable broadband", min_length=1, max_length=120)
    bandwidthMbps: float = Field(..., gt=0.05, le=1000.0, description="Available bandwidth in Mbps")
    latencyMs: float = Field(default=40.0, ge=0.0, le=5000.0, description="One-way or added RTT latency in ms")
    packetLossPct: float = Field(default=0.0, ge=0.0, le=50.0, description="Simulated packet loss percentage")


class ExperimentSource(BaseModel):
    """Media source attached to an experiment."""

    type: Literal["uploaded", "local_preview", "hls"]
    video_id: Optional[str] = None
    manifest_url: Optional[str] = None
    file_name: Optional[str] = None
    file_size_bytes: Optional[int] = Field(default=None, ge=0)
    mime_type: Optional[str] = None


class CreateExperimentRequest(BaseModel):
    """Request payload for POST /api/experiments."""

    name: str = Field(..., min_length=1, max_length=200)
    source: ExperimentSource
    algorithm: Literal["streamwise", "conventional"] = "streamwise"
    viewer_mode: Literal["balanced", "quality_first", "data_saver"] = "balanced"
    network_profile: NetworkProfile


class SegmentEvent(BaseModel):
    """Single measured segment download and ABR decision event."""

    segment_index: Optional[int] = Field(default=None, ge=0)
    segment_id: Optional[str] = None
    rendition_id: Optional[str] = None
    resolution: Optional[str] = None
    bitrate_kbps: Optional[float] = Field(default=None, ge=0.0)
    bytes_loaded: int = Field(..., ge=0)
    download_ms: float = Field(..., ge=0.0)
    throughput_kbps: float = Field(..., ge=0.0)
    buffer_s: float = Field(default=0.0, ge=0.0)
    importance_score: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    decision_reason: Optional[str] = None
    timestamp: Optional[str] = None


class MeasuredMetrics(BaseModel):
    """Aggregated real playback telemetry measured by the video player."""

    avg_bitrate_kbps: float = Field(default=0.0, ge=0.0)
    peak_bitrate_kbps: float = Field(default=0.0, ge=0.0)
    min_bitrate_kbps: float = Field(default=0.0, ge=0.0)
    total_bytes_transferred: int = Field(default=0, ge=0)
    segments_loaded: int = Field(default=0, ge=0)
    rebuffer_count: int = Field(default=0, ge=0)
    rebuffer_duration_s: float = Field(default=0.0, ge=0.0)
    quality_switches: int = Field(default=0, ge=0)
    avg_buffer_s: float = Field(default=0.0, ge=0.0)
    playback_duration_s: float = Field(default=0.0, ge=0.0)
    estimated_throughput_kbps: float = Field(default=0.0, ge=0.0)
    dropped_frames: int = Field(default=0, ge=0)
    qoe_score: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    measured_at: Optional[str] = None


class ExperimentMeasurementsRequest(BaseModel):
    """Payload for POST /api/experiments/{experiment_id}/measurements."""

    status: Literal["running", "completed", "stopped"] = "completed"
    player_metrics: MeasuredMetrics
    segment_events: List[SegmentEvent] = Field(default_factory=list)
    decisions: Optional[List[Dict[str, Any]]] = None


class NetworkConfigureRequest(BaseModel):
    """Payload for POST /api/network/configure."""

    experiment_id: Optional[str] = None
    name: str = Field(default="Custom network", min_length=1, max_length=120)
    bandwidthMbps: float = Field(..., gt=0.05, le=1000.0)
    latencyMs: float = Field(default=40.0, ge=0.0, le=5000.0)
    packetLossPct: float = Field(default=0.0, ge=0.0, le=50.0)


class ExperimentDecisionSummary(BaseModel):
    """Summary of initial or latest segment decisions for an experiment."""

    window_budget_kbit: Optional[float] = None
    used_kbit: Optional[float] = None
    predicted_min_buffer_s: Optional[float] = None
    constraints_binding: List[str] = Field(default_factory=list)
    effective_throughput_kbps: Optional[float] = None


class ExperimentResponse(BaseModel):
    """Full persisted representation of a streaming experiment."""

    id: str
    name: str
    status: str
    created_at: str
    updated_at: str
    video_id: Optional[str] = None
    manifest_url: Optional[str] = None
    source: ExperimentSource
    algorithm: Literal["streamwise", "conventional"]
    viewer_mode: Literal["balanced", "quality_first", "data_saver"] = "balanced"
    network_profile: NetworkProfile
    decisions: List[Dict[str, Any]] = Field(default_factory=list)
    adapted_segments: List[Dict[str, Any]] = Field(default_factory=list)
    decision_summary: Optional[ExperimentDecisionSummary] = None
    metrics: Optional[MeasuredMetrics] = None
    segment_events: List[SegmentEvent] = Field(default_factory=list)
    notes: Optional[str] = None


class ExperimentListResponse(BaseModel):
    """List response for GET /api/experiments."""

    experiments: List[ExperimentResponse]
    total: int
