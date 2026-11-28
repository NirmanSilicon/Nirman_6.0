import { useEffect, useRef, useState } from "react";
import { AlertCircle, Play } from "lucide-react";
import { getVideoDecisions } from "../services/videoService";

function getBufferedAhead(video) {
  if (!video || !video.buffered) return 0;
  const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
  for (let i = 0; i < video.buffered.length; i += 1) {
    const start = video.buffered.start(i);
    const end = video.buffered.end(i);
    if (cur >= start - 0.1 && cur <= end) {
      return Math.max(0, end - cur);
    }
  }
  return 0;
}

function parseSegmentUri(uri) {
  const clean = String(uri || "").split("?")[0];
  const renditionMatch = clean.match(/\/(\d+p)\/([^/]+)$/i);
  const segMatch = clean.match(/segment_(\d+)\.ts$/i);
  return {
    renditionId: renditionMatch ? renditionMatch[1] : null,
    segmentIndex: segMatch ? Number(segMatch[1]) : null
  };
}

function selectTrackForRendition(tracks, renditionId, adaptedSegment) {
  if (!Array.isArray(tracks) || tracks.length === 0 || !renditionId) return null;
  const renditionsMeta = Array.isArray(adaptedSegment?.renditions) ? adaptedSegment.renditions : [];
  const meta = renditionsMeta.find((item) => item && item.id === renditionId);
  if (meta && Number.isFinite(meta.height)) {
    const byExactDims = tracks.find((t) => t.height === meta.height && (!meta.width || t.width === meta.width));
    if (byExactDims) return byExactDims;
    const byHeight = tracks.find((t) => t.height === meta.height);
    if (byHeight) return byHeight;
  }
  const parsedHeight = Number.parseInt(String(renditionId), 10);
  if (Number.isFinite(parsedHeight)) {
    const byParsed = tracks.find((t) => t.height === parsedHeight);
    if (byParsed) return byParsed;
  }
  return null;
}

/**
 * Local MP4/WebM/MOV files use the browser's native video element.
 * HLS URLs use Shaka Player with real segment telemetry & StreamWise/Conventional ABR.
 */
export default function VideoPlayer({
  source,
  title,
  experiment = null,
  autoPlay = false,
  onTelemetry = null,
  onDecisionsUpdate = null,
  onMeasureFlush = null
}) {
  const videoRef = useRef(null);
  const [error, setError] = useState("");
  const callbacksRef = useRef({ onTelemetry, onDecisionsUpdate, onMeasureFlush });
  callbacksRef.current = { onTelemetry, onDecisionsUpdate, onMeasureFlush };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source?.url) return undefined;

    let player = null;
    let netEngine = null;
    let responseFilter = null;
    let cancelled = false;
    let flushTimer = null;

    setError("");
    video.pause();
    video.removeAttribute("src");
    video.load();

    // Real measurement state for HLS experiment playback
    const state = {
      segmentEvents: [],
      throughputSamples: [],
      bufferSamples: [],
      bitrateSamples: [],
      totalBytes: 0,
      rebufferCount: 0,
      rebufferDurationS: 0,
      rebufferStartedAt: null,
      qualitySwitches: 0,
      lastRenditionId: null,
      lastDecisionAt: 0,
      decisionInFlight: false,
      decisions: Array.isArray(experiment?.decisions) ? [...experiment.decisions] : [],
      adaptedSegments: Array.isArray(experiment?.adapted_segments) ? [...experiment.adapted_segments] : [],
      lastFlushedSegments: 0
    };

    const buildMetricsSnapshot = () => {
      const stats = player ? player.getStats() : null;
      const bitrates = state.bitrateSamples;
      const avgBitrate = bitrates.length
        ? bitrates.reduce((a, b) => a + b, 0) / bitrates.length
        : (stats?.streamBandwidth ? stats.streamBandwidth / 1000 : 0);
      const peakBitrate = bitrates.length ? Math.max(...bitrates) : avgBitrate;
      const minBitrate = bitrates.length ? Math.min(...bitrates) : avgBitrate;
      const avgBuffer = state.bufferSamples.length
        ? state.bufferSamples.reduce((a, b) => a + b, 0) / state.bufferSamples.length
        : getBufferedAhead(video);
      const estThroughput = state.throughputSamples.length
        ? state.throughputSamples.reduce((a, b) => a + b, 0) / state.throughputSamples.length
        : (stats?.estimatedBandwidth ? stats.estimatedBandwidth / 1000 : 0);
      const liveRebufferExtra = state.rebufferStartedAt ? (performance.now() - state.rebufferStartedAt) / 1000 : 0;

      return {
        player_metrics: {
          avg_bitrate_kbps: Number(avgBitrate.toFixed(2)),
          peak_bitrate_kbps: Number(peakBitrate.toFixed(2)),
          min_bitrate_kbps: Number(minBitrate.toFixed(2)),
          total_bytes_transferred: state.totalBytes || Number(stats?.bytesDownloaded || 0),
          segments_loaded: state.segmentEvents.length,
          rebuffer_count: state.rebufferCount,
          rebuffer_duration_s: Number((state.rebufferDurationS + liveRebufferExtra).toFixed(3)),
          quality_switches: state.qualitySwitches,
          avg_buffer_s: Number(avgBuffer.toFixed(2)),
          playback_duration_s: Number((video.currentTime || stats?.playTime || 0).toFixed(2)),
          estimated_throughput_kbps: Number(estThroughput.toFixed(2)),
          dropped_frames: Number(stats?.droppedFrames || 0)
        },
        segment_events: state.segmentEvents,
        decisions: state.decisions
      };
    };

    const emitTelemetry = (extra = {}) => {
      if (!callbacksRef.current.onTelemetry) return;
      const stats = player ? player.getStats() : null;
      const snapshot = buildMetricsSnapshot();
      callbacksRef.current.onTelemetry({
        ...snapshot.player_metrics,
        currentTime: Number((video.currentTime || 0).toFixed(2)),
        duration: Number.isFinite(video.duration) ? Number(video.duration.toFixed(2)) : 0,
        bufferedAhead: Number(getBufferedAhead(video).toFixed(2)),
        resolution: stats?.width && stats?.height ? `${stats.width}x${stats.height}` : "-",
        activeRendition: state.lastRenditionId || (stats?.height ? `${stats.height}p` : "-"),
        ...extra
      });
    };

    const flushMeasurements = (runStatus = "running", force = false) => {
      if (!experiment?.id || !callbacksRef.current.onMeasureFlush) return;
      if (!force && state.segmentEvents.length === 0) return;
      if (!force && runStatus === "running" && state.segmentEvents.length === state.lastFlushedSegments) return;
      state.lastFlushedSegments = state.segmentEvents.length;
      callbacksRef.current.onMeasureFlush(buildMetricsSnapshot(), runStatus);
    };

    const applyDecisionForSegment = (targetIndex) => {
      if (!player || experiment?.algorithm !== "streamwise") return null;
      const dec = state.decisions[targetIndex] || state.decisions[state.decisions.length - 1];
      if (!dec) return null;
      const segCtx = state.adaptedSegments[targetIndex] || null;
      const track = selectTrackForRendition(player.getVariantTracks(), dec.rendition_id, segCtx);
      if (track && !track.active) {
        player.selectVariantTrack(track, false);
      }
      return dec;
    };

    const maybeRefreshDecisions = async (latestThroughputKbps, bufferS, nextIndex) => {
      if (
        !player ||
        !experiment?.video_id ||
        experiment?.algorithm !== "streamwise" ||
        state.decisionInFlight ||
        !Number.isFinite(latestThroughputKbps) ||
        latestThroughputKbps <= 0
      ) {
        return;
      }
      const now = Date.now();
      if (now - state.lastDecisionAt < 3000) return;
      state.decisionInFlight = true;
      state.lastDecisionAt = now;
      try {
        const resp = await getVideoDecisions(experiment.video_id, {
          network: {
            throughput_estimate_kbps: Number(latestThroughputKbps.toFixed(2)),
            safety_margin: 0.8
          },
          player: {
            buffer_s: Number(bufferS.toFixed(2)),
            min_buffer_s: 5.0,
            max_buffer_s: 30.0,
            last_rendition_id: state.lastRenditionId
          },
          viewer: {
            mode: experiment.viewer_mode || "balanced"
          }
        });
        if (cancelled) return;
        if (Array.isArray(resp?.decisions) && resp.decisions.length > 0) {
          state.decisions = resp.decisions;
          if (Array.isArray(resp.adapted_segments)) {
            state.adaptedSegments = resp.adapted_segments;
          }
          callbacksRef.current.onDecisionsUpdate?.(state.decisions, state.adaptedSegments);
          applyDecisionForSegment(nextIndex);
        }
      } catch {
        // Keep existing decision plan or allow playback to continue smoothly
      } finally {
        state.decisionInFlight = false;
      }
    };

    const onWaiting = () => {
      if (video.currentTime > 0 && !video.ended && state.rebufferStartedAt === null) {
        state.rebufferCount += 1;
        state.rebufferStartedAt = performance.now();
        emitTelemetry();
      }
    };

    const onPlaying = () => {
      if (state.rebufferStartedAt !== null) {
        state.rebufferDurationS += (performance.now() - state.rebufferStartedAt) / 1000;
        state.rebufferStartedAt = null;
      }
      emitTelemetry();
    };

    const onTimeUpdate = () => {
      state.bufferSamples.push(getBufferedAhead(video));
      if (state.bufferSamples.length > 120) state.bufferSamples.shift();
      emitTelemetry();
    };

    const onPause = () => {
      if (!video.ended) flushMeasurements("running");
    };

    const onEnded = () => {
      if (state.rebufferStartedAt !== null) {
        state.rebufferDurationS += (performance.now() - state.rebufferStartedAt) / 1000;
        state.rebufferStartedAt = null;
      }
      emitTelemetry();
      flushMeasurements("completed", true);
    };

    const onAdaptation = () => {
      if (!player) return;
      const active = player.getVariantTracks().find((t) => t.active);
      if (active) {
        const rid = active.height ? `${active.height}p` : `track-${active.id}`;
        if (state.lastRenditionId && state.lastRenditionId !== rid) {
          state.qualitySwitches += 1;
        }
        state.lastRenditionId = rid;
      }
      emitTelemetry();
    };

    const attach = async () => {
      if (source.kind === "hls") {
        try {
          const shaka = await import("shaka-player");
          if (cancelled) return;
          shaka.default.polyfill.installAll();
          if (!shaka.default.Player.isBrowserSupported()) {
            throw new Error("This browser does not support Shaka playback.");
          }

          player = new shaka.default.Player();
          await player.attach(video);
          if (cancelled) {
            await player.destroy();
            return;
          }

          player.addEventListener("error", (event) => {
            const detail = event.detail;
            setError(`HLS playback error${detail?.code ? ` (${detail.code})` : ""}. Check the backend server and manifest URL.`);
          });
          player.addEventListener("adaptation", onAdaptation);
          player.addEventListener("variantchanged", onAdaptation);

          const isStreamWise = experiment?.algorithm === "streamwise" && Boolean(experiment?.video_id);
          player.configure({
            abr: {
              enabled: !isStreamWise,
              defaultBandwidthEstimate: experiment?.network_profile?.bandwidthMbps
                ? experiment.network_profile.bandwidthMbps * 1000000
                : 2000000
            },
            streaming: {
              bufferingGoal: 12,
              rebufferingGoal: 2
            }
          });

          netEngine = player.getNetworkingEngine();
          const SegmentRequestType = shaka.default.net.NetworkingEngine.RequestType.SEGMENT;

          responseFilter = (type, response, context) => {
            if (cancelled || type !== SegmentRequestType) return;
            const bytes = response?.data?.byteLength || 0;
            const timeMs = Math.max(1, Number(response?.timeMs || 1));
            const throughputKbps = (bytes * 8.0) / timeMs;
            const parsed = parseSegmentUri(response?.uri);
            const activeTrack = player ? player.getVariantTracks().find((t) => t.active) : null;
            const renditionId = parsed.renditionId || (activeTrack?.height ? `${activeTrack.height}p` : state.lastRenditionId || "auto");
            const segIdx = parsed.segmentIndex ?? (context?.segment?.position ?? state.segmentEvents.length);
            const adaptedCtx = state.adaptedSegments[segIdx] || null;
            const decision = state.decisions[segIdx] || null;
            const renditionMeta = adaptedCtx?.renditions?.find((r) => r.id === renditionId);
            const bitrateKbps = decision?.rendition_id === renditionId && decision?.bitrate_kbps
              ? Number(decision.bitrate_kbps)
              : renditionMeta?.bitrate_kbps || (activeTrack?.bandwidth ? activeTrack.bandwidth / 1000 : throughputKbps);

            if (state.lastRenditionId && state.lastRenditionId !== renditionId) {
              state.qualitySwitches += 1;
            }
            state.lastRenditionId = renditionId;
            state.totalBytes += bytes;
            state.throughputSamples.push(throughputKbps);
            if (state.throughputSamples.length > 8) state.throughputSamples.shift();
            if (Number.isFinite(bitrateKbps) && bitrateKbps > 0) {
              state.bitrateSamples.push(bitrateKbps);
            }

            const bufferS = getBufferedAhead(video);
            state.segmentEvents.push({
              segment_index: segIdx,
              segment_id: adaptedCtx?.segment_id || `seg_${String(segIdx).padStart(4, "0")}`,
              rendition_id: renditionId,
              resolution: activeTrack?.width && activeTrack?.height ? `${activeTrack.width}x${activeTrack.height}` : renditionId,
              bitrate_kbps: Number(bitrateKbps.toFixed(2)),
              bytes_loaded: bytes,
              download_ms: Number(timeMs.toFixed(2)),
              throughput_kbps: Number(throughputKbps.toFixed(2)),
              buffer_s: Number(bufferS.toFixed(2)),
              importance_score: adaptedCtx?.importance_score ?? null,
              decision_reason: decision?.explanation?.human || (experiment?.algorithm === "conventional" ? "Shaka throughput ABR" : null),
              timestamp: new Date().toISOString()
            });

            emitTelemetry();

            if (isStreamWise) {
              const avgThroughput = state.throughputSamples.reduce((a, b) => a + b, 0) / state.throughputSamples.length;
              const nextIdx = Math.min(Math.max(0, state.adaptedSegments.length - 1), segIdx + 1);
              applyDecisionForSegment(nextIdx);
              maybeRefreshDecisions(avgThroughput, bufferS, nextIdx);
            }
          };

          netEngine.registerResponseFilter(responseFilter);

          video.addEventListener("waiting", onWaiting);
          video.addEventListener("playing", onPlaying);
          video.addEventListener("timeupdate", onTimeUpdate);
          video.addEventListener("pause", onPause);
          video.addEventListener("ended", onEnded);

          await player.load(source.url);
          if (cancelled) return;

          if (isStreamWise && state.decisions.length > 0) {
            applyDecisionForSegment(0);
          }

          flushTimer = window.setInterval(() => {
            if (!video.paused && !video.ended) {
              flushMeasurements("running");
            }
          }, 4000);

          emitTelemetry();
          if (autoPlay) {
            video.play().catch(() => {
              // Browser autoplay policy may require explicit user click
            });
          }
        } catch (err) {
          if (!cancelled) setError(err.message || "Unable to load this HLS stream.");
        }
      } else {
        video.src = source.url;
        video.load();
      }
    };

    attach();
    return () => {
      cancelled = true;
      if (flushTimer) window.clearInterval(flushTimer);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onEnded);
      if (state.segmentEvents.length > 0 && !video.ended) {
        flushMeasurements("stopped", true);
      }
      video.pause();
      if (netEngine && responseFilter) {
        try {
          netEngine.unregisterResponseFilter(responseFilter);
        } catch {
          // Ignore cleanup errors
        }
      }
      if (player) player.destroy().catch(() => {});
      video.removeAttribute("src");
      video.load();
    };
  }, [source?.url, source?.kind, experiment?.id, experiment?.algorithm, experiment?.viewer_mode]);

  if (!source?.url) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-[#090909] text-center">
        <div className="grid h-14 w-14 place-items-center rounded-full border border-[#3c3c3c] text-imdb-gold"><Play size={22} /></div>
        <p className="text-sm font-semibold text-imdb-white">Your video preview will appear here</p>
        <p className="text-xs text-imdb-silver">Select a local video or enter an HLS manifest URL</p>
      </div>
    );
  }

  return (
    <div className="video-frame relative aspect-video w-full overflow-hidden bg-black">
      <video ref={videoRef} controls playsInline preload="metadata" className="h-full w-full" aria-label={title || "Video preview"} />
      {error && (
        <div role="alert" className="absolute inset-x-3 bottom-3 flex items-start gap-2 rounded-lg border border-red-500/40 bg-black/90 p-3 text-xs text-red-200">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />{error}
        </div>
      )}
    </div>
  );
}
