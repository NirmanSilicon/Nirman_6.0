"""Integration tests for /api/experiments, measurements, network configuration, and shaped HLS delivery."""

import io
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from backend.app.config.settings import Settings, get_settings
from backend.app.main import app
from backend.app.modules.video_processing.transcoder import get_ffmpeg_executable


def _find_ffmpeg() -> str | None:
    try:
        return get_ffmpeg_executable()
    except Exception:
        return None


class ExperimentsAPITestCase(unittest.TestCase):
    """End-to-end tests for experiment creation, archive, measurements, and HLS delivery."""

    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.TemporaryDirectory()
        cls.temp_path = Path(cls.temp_dir.name)
        cls.ffmpeg_bin = _find_ffmpeg()
        cls.mp4_5s_bytes = b""

        if cls.ffmpeg_bin:
            fixture = cls.temp_path / "exp_fixture.mp4"
            subprocess.run(
                [
                    cls.ffmpeg_bin, "-nostdin", "-v", "error",
                    "-f", "lavfi", "-i", "testsrc=duration=5:size=1280x720:rate=30",
                    "-f", "lavfi", "-i", "sine=frequency=880:duration=5",
                    "-c:v", "libx264", "-preset", "ultrafast",
                    "-c:a", "aac", "-t", "5",
                    str(fixture), "-y",
                ],
                check=True,
                timeout=30,
            )
            cls.mp4_5s_bytes = fixture.read_bytes()

    @classmethod
    def tearDownClass(cls):
        cls.temp_dir.cleanup()

    def setUp(self):
        self.run_dir = Path(tempfile.mkdtemp(dir=self.temp_path))
        self.test_settings = Settings(
            storage_dir=str(self.run_dir),
            max_upload_size_mb=500,
            ffmpeg_path=self.ffmpeg_bin,
            transcoding_timeout_seconds=60,
            hls_segment_duration_seconds=4,
            hls_timeout_seconds=60,
        )
        app.dependency_overrides[get_settings] = lambda: self.test_settings
        self.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides.clear()
        shutil.rmtree(self.run_dir, ignore_errors=True)

    def _prepare_video(self) -> str:
        if not self.mp4_5s_bytes:
            self.skipTest("FFmpeg unavailable.")
        up = self.client.post(
            "/api/videos/upload",
            files={"file": ("lecture.mp4", io.BytesIO(self.mp4_5s_bytes), "video/mp4")},
        )
        self.assertEqual(up.status_code, 200, up.text)
        vid = up.json()["video_id"]
        self.assertEqual(self.client.post(f"/api/videos/{vid}/transcode").status_code, 200)
        self.assertEqual(self.client.post(f"/api/videos/{vid}/hls").status_code, 200)
        self.assertEqual(self.client.post(f"/analysis/analyze/{vid}").status_code, 200)
        return vid

    def test_01_create_list_measure_and_serve_experiment(self):
        """Full experiment flow: create (streamwise + conventional), list, measure, configure, and serve HLS."""
        vid = self._prepare_video()

        create_payload = {
            "name": "Lecture Comparison SW",
            "source": {"type": "uploaded", "video_id": vid, "file_name": "lecture.mp4"},
            "algorithm": "streamwise",
            "viewer_mode": "balanced",
            "network_profile": {
                "name": "Fast test",
                "bandwidthMbps": 120.0,
                "latencyMs": 0.0,
                "packetLossPct": 0.0,
            },
        }
        res = self.client.post("/api/experiments", json=create_payload)
        self.assertEqual(res.status_code, 200, res.text)
        exp = res.json()
        exp_id = exp["id"]

        self.assertTrue(exp_id.startswith("exp_"))
        self.assertEqual(exp["status"], "ready")
        self.assertEqual(exp["video_id"], vid)
        self.assertEqual(exp["manifest_url"], f"/api/experiments/{exp_id}/hls/master.m3u8")
        self.assertGreater(len(exp["decisions"]), 0)
        self.assertEqual(len(exp["decisions"]), len(exp["adapted_segments"]))
        self.assertIsNone(exp["metrics"])

        # Conventional ABR run on the same video
        conv_res = self.client.post(
            "/api/experiments",
            json={**create_payload, "name": "Lecture Comparison Conv", "algorithm": "conventional"},
        )
        self.assertEqual(conv_res.status_code, 200, conv_res.text)
        self.assertGreater(len(conv_res.json()["decisions"]), 0)

        # Archive listing
        list_res = self.client.get("/api/experiments")
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(list_res.json()["total"], 2)

        # GET /api/decisions?experiment_id=...
        dec_res = self.client.get(f"/api/decisions?experiment_id={exp_id}")
        self.assertEqual(dec_res.status_code, 200)
        self.assertEqual(dec_res.json()["experiment_id"], exp_id)
        self.assertEqual(len(dec_res.json()["decisions"]), len(exp["decisions"]))

        # Record real player measurements
        meas_res = self.client.post(
            f"/api/experiments/{exp_id}/measurements",
            json={
                "status": "completed",
                "player_metrics": {
                    "avg_bitrate_kbps": 1850.0,
                    "peak_bitrate_kbps": 2200.0,
                    "min_bitrate_kbps": 900.0,
                    "total_bytes_transferred": 1150000,
                    "segments_loaded": 2,
                    "rebuffer_count": 0,
                    "rebuffer_duration_s": 0.0,
                    "quality_switches": 1,
                    "avg_buffer_s": 6.4,
                    "playback_duration_s": 5.0,
                    "estimated_throughput_kbps": 4500.0,
                    "dropped_frames": 0,
                },
                "segment_events": [
                    {
                        "segment_index": 0,
                        "segment_id": "seg_0000",
                        "rendition_id": "720p",
                        "bitrate_kbps": 2200.0,
                        "bytes_loaded": 650000,
                        "download_ms": 120.0,
                        "throughput_kbps": 43333.3,
                        "buffer_s": 4.0,
                    }
                ],
            },
        )
        self.assertEqual(meas_res.status_code, 200, meas_res.text)
        measured = meas_res.json()
        self.assertEqual(measured["status"], "completed")
        self.assertIsNotNone(measured["metrics"]["qoe_score"])
        self.assertEqual(len(measured["segment_events"]), 1)

        # GET /api/metrics?experiment_id=...
        met_res = self.client.get(f"/api/metrics?experiment_id={exp_id}")
        self.assertEqual(met_res.status_code, 200)
        self.assertEqual(met_res.json()["metrics"]["segments_loaded"], 2)

        # POST /api/network/configure
        net_res = self.client.post(
            "/api/network/configure",
            json={
                "experiment_id": exp_id,
                "name": "Constrained 3G",
                "bandwidthMbps": 1.5,
                "latencyMs": 120.0,
                "packetLossPct": 1.0,
            },
        )
        self.assertEqual(net_res.status_code, 200, net_res.text)
        self.assertEqual(net_res.json()["status"], "applied")

        # Restore fast profile for instantaneous HLS delivery check
        self.client.post(
            "/api/network/configure",
            json={
                "experiment_id": exp_id,
                "name": "Fast test",
                "bandwidthMbps": 120.0,
                "latencyMs": 0.0,
                "packetLossPct": 0.0,
            },
        )

        # Experiment-scoped HLS playlist & segment delivery
        master_res = self.client.get(f"/api/experiments/{exp_id}/hls/master.m3u8")
        self.assertEqual(master_res.status_code, 200)
        self.assertIn("#EXTM3U", master_res.text)

        pl_res = self.client.get(f"/api/experiments/{exp_id}/hls/360p/playlist.m3u8")
        self.assertEqual(pl_res.status_code, 200)
        self.assertIn("segment_000.ts", pl_res.text)

        seg_res = self.client.get(f"/api/experiments/{exp_id}/hls/360p/segment_000.ts")
        self.assertEqual(seg_res.status_code, 200)
        self.assertGreater(len(seg_res.content), 0)

        range_res = self.client.get(
            f"/api/experiments/{exp_id}/hls/360p/segment_000.ts",
            headers={"Range": "bytes=0-187"},
        )
        self.assertEqual(range_res.status_code, 206)
        self.assertEqual(len(range_res.content), 188)

    def test_02_external_hls_experiment_and_error_cases(self):
        """Verify external HLS experiment creation and 400/404/422 error responses."""
        ext_res = self.client.post(
            "/api/experiments",
            json={
                "name": "External HLS",
                "source": {"type": "hls", "manifest_url": "https://example.com/master.m3u8"},
                "algorithm": "conventional",
                "network_profile": {"name": "Default", "bandwidthMbps": 5.0, "latencyMs": 40.0, "packetLossPct": 0.0},
            },
        )
        self.assertEqual(ext_res.status_code, 200, ext_res.text)
        self.assertEqual(ext_res.json()["manifest_url"], "https://example.com/master.m3u8")

        self.assertEqual(self.client.get("/api/experiments/invalid-id").status_code, 400)
        self.assertEqual(self.client.get("/api/experiments/exp_0000000000000000").status_code, 404)

        missing_vid = self.client.post(
            "/api/experiments",
            json={
                "name": "Missing video",
                "source": {"type": "uploaded"},
                "algorithm": "streamwise",
                "network_profile": {"name": "Default", "bandwidthMbps": 5.0, "latencyMs": 40.0, "packetLossPct": 0.0},
            },
        )
        self.assertEqual(missing_vid.status_code, 422)
