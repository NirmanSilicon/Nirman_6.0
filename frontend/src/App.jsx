import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Archive,
  Check,
  ChevronRight,
  CircleHelp,
  CloudUpload,
  FileVideo,
  Gauge,
  Layers3,
  Link2,
  Loader2,
  Play,
  Radio,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Wifi
} from "lucide-react";
import Sidebar from "./components/Sidebar";
import VideoPlayer from "./components/VideoPlayer";
import { useObjectUrl } from "./hooks/useObjectUrl";
import { config } from "./config";
import {
  analyzeVideo,
  isHlsUrl,
  packageHls,
  transcodeVideo,
  uploadVideo,
  validateVideoFile
} from "./services/videoService";
import {
  createExperiment,
  getExperiment,
  listExperiments,
  submitMeasurements
} from "./services/experimentService";
import { configureNetwork } from "./services/networkService";

const initialNetwork = { name: "Stable broadband", bandwidthMbps: 8, latencyMs: 40, packetLossPct: 0 };
const pageTitles = {
  studio: ["Experiment studio", "Set up a controlled streaming comparison."],
  playback: ["Playback lab", "Play the experiment HLS stream and measure real network telemetry."],
  intelligence: ["Segment intelligence", "Per-segment content analysis and controller rendition decisions."],
  analytics: ["Analytics", "Measured QoE metrics, transferred bytes, and segment download telemetry."],
  archive: ["Experiment archive", "Your saved experiment runs from the backend."]
};

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="mono mb-2 text-[10px] font-medium uppercase tracking-[.2em] text-imdb-gold">{eyebrow}</p>
        <h2 className="text-2xl font-bold tracking-tight text-imdb-white sm:text-[28px]">{title}</h2>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-6 text-imdb-silver">{description}</p>
      </div>
      {action}
    </div>
  );
}
function Panel({ children, className = "" }) { return <section className={`panel ${className}`}>{children}</section>; }
function FieldLabel({ children }) { return <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[.12em] text-imdb-silver">{children}</label>; }

function resolveManifestUrl(manifestUrl) {
  if (!manifestUrl) return "";
  if (/^https?:\/\//i.test(manifestUrl)) return manifestUrl;
  return `${config.apiBaseUrl}${manifestUrl.startsWith("/") ? "" : "/"}${manifestUrl}`;
}

function formatBytes(bytes) {
  const num = Number(bytes || 0);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export default function App() {
  const [active, setActive] = useState("studio");
  const [file, setFile] = useState(null);
  const [sourceMode, setSourceMode] = useState("file");
  const [hlsInput, setHlsInput] = useState("");
  const [hlsUrl, setHlsUrl] = useState("");
  const [fileError, setFileError] = useState("");
  const [experimentError, setExperimentError] = useState("");
  const [notice, setNotice] = useState("");
  const [network, setNetwork] = useState(initialNetwork);
  const [algorithm, setAlgorithm] = useState("streamwise");
  const [viewerMode, setViewerMode] = useState("balanced");
  const [experimentName, setExperimentName] = useState("Lecture video comparison");
  const [busy, setBusy] = useState(false);
  const [setupStage, setSetupStage] = useState("");
  const [runs, setRuns] = useState([]);
  const [activeExperiment, setActiveExperiment] = useState(null);
  const [liveTelemetry, setLiveTelemetry] = useState(null);
  const [loadingRuns, setLoadingRuns] = useState(false);
  const inputRef = useRef(null);
  const preparedVideosRef = useRef(new Map());
  const objectUrl = useObjectUrl(file);

  const source = useMemo(() => {
    if (sourceMode === "hls" && hlsUrl) return { kind: "hls", url: hlsUrl, name: hlsUrl };
    if (file && objectUrl) return { kind: "file", url: objectUrl, name: file.name };
    return null;
  }, [sourceMode, hlsUrl, file, objectUrl]);

  const playbackSource = useMemo(() => {
    if (activeExperiment?.manifest_url) {
      return {
        kind: "hls",
        url: resolveManifestUrl(activeExperiment.manifest_url),
        name: activeExperiment.source?.file_name || activeExperiment.name
      };
    }
    return source;
  }, [activeExperiment, source]);

  const refreshArchive = useCallback(async () => {
    if (config.useMockApi) return;
    setLoadingRuns(true);
    try {
      const data = await listExperiments();
      const items = Array.isArray(data?.experiments) ? data.experiments : [];
      setRuns(items);
      setActiveExperiment((current) => {
        if (!current) return items[0] || null;
        return items.find((item) => item.id === current.id) || current;
      });
    } catch {
      // Backend may still be starting up; user sees errors when taking actions
    } finally {
      setLoadingRuns(false);
    }
  }, []);

  useEffect(() => {
    refreshArchive();
    return () => { setNotice(""); };
  }, [refreshArchive]);

  const selectFile = (nextFile) => {
    setFileError("");
    setExperimentError("");
    if (!nextFile) return;
    try {
      validateVideoFile(nextFile);
      setFile(nextFile);
      setSourceMode("file");
      setHlsUrl("");
      setNotice("Video selected. Preview uses the local file; starting an experiment will upload and package it on the backend.");
    } catch (err) {
      setFileError(err.message);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const applyHls = () => {
    const trimmed = hlsInput.trim();
    if (!trimmed || !/^https?:\/\//i.test(trimmed) || !isHlsUrl(trimmed)) {
      setFileError("Enter a valid http(s) HLS .m3u8 manifest URL.");
      return;
    }
    setFileError("");
    setHlsUrl(trimmed);
    setSourceMode("hls");
    setNotice("HLS source selected. Local file selection has not been changed.");
  };

  const startExperiment = async () => {
    setExperimentError("");
    if (!source) {
      setExperimentError("Select a local video or an HLS manifest before starting.");
      return;
    }
    setBusy(true);
    try {
      if (config.useMockApi) {
        const run = {
          id: `LOCAL-${Date.now()}`,
          name: experimentName.trim() || "Untitled experiment",
          algorithm,
          viewer_mode: viewerMode,
          source: { type: source.kind, file_name: source.name },
          network_profile: network,
          created_at: new Date().toISOString(),
          status: "Prepared locally",
          isMock: true
        };
        setRuns((current) => [run, ...current]);
        setActiveExperiment(run);
        setNotice("Experiment configuration prepared locally. Connect the backend API to execute and measure a real run.");
        return;
      }

      let sourcePayload;
      if (source.kind === "hls") {
        sourcePayload = { type: "hls", manifest_url: source.url };
      } else {
        const fileKey = `${file.name}:${file.size}:${file.lastModified}`;
        let videoId = preparedVideosRef.current.get(fileKey);

        if (!videoId) {
          setSetupStage("Uploading video...");
          const uploaded = await uploadVideo(file);
          videoId = uploaded.video_id;

          setSetupStage("Transcoding renditions (360p/480p/720p/1080p)...");
          await transcodeVideo(videoId);

          setSetupStage("Packaging HLS playlists...");
          const hlsResult = await packageHls(videoId);
          if (hlsResult?.status === "failed" || !hlsResult?.master_playlist_url) {
            const firstErr = hlsResult?.failed_renditions?.[0]?.error;
            throw new Error(firstErr || `HLS packaging failed for video ${videoId}.`);
          }

          setSetupStage("Analyzing segment content...");
          await analyzeVideo(videoId);

          preparedVideosRef.current.set(fileKey, videoId);
        }

        sourcePayload = {
          type: "uploaded",
          video_id: videoId,
          file_name: file.name,
          file_size_bytes: file.size,
          mime_type: file.type || "application/octet-stream"
        };
      }

      setSetupStage("Creating experiment...");
      const created = await createExperiment({
        name: experimentName.trim() || "Untitled experiment",
        source: sourcePayload,
        algorithm,
        viewer_mode: viewerMode,
        network_profile: network
      });

      setRuns((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      setActiveExperiment(created);
      setLiveTelemetry(null);
      setActive("playback");
      setNotice(`Experiment ${created.id} ready. Play the stream in Playback lab to measure real QoE metrics.`);
    } catch (err) {
      setExperimentError(err.message || "Could not start the experiment.");
    } finally {
      setBusy(false);
      setSetupStage("");
    }
  };

  const handleMeasureFlush = useCallback(async (measurements, status) => {
    if (!activeExperiment?.id || activeExperiment.isMock || config.useMockApi) return;
    try {
      const updated = await submitMeasurements(activeExperiment.id, {
        status,
        ...measurements
      });
      setActiveExperiment(updated);
      setRuns((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch {
      // Keep playback smooth even if a background telemetry flush fails
    }
  }, [activeExperiment?.id, activeExperiment?.isMock]);

  const handleDecisionsUpdate = useCallback((decisions, adaptedSegments) => {
    setActiveExperiment((current) => {
      if (!current) return current;
      return {
        ...current,
        decisions: decisions || current.decisions,
        adapted_segments: adaptedSegments || current.adapted_segments
      };
    });
  }, []);

  const applyNetworkToActive = async () => {
    if (!activeExperiment?.id || activeExperiment.isMock || config.useMockApi) return;
    try {
      const res = await configureNetwork({
        experiment_id: activeExperiment.id,
        ...network
      });
      const refreshed = await getExperiment(activeExperiment.id);
      setActiveExperiment(refreshed);
      setRuns((current) => current.map((item) => (item.id === refreshed.id ? refreshed : item)));
      setNotice(`Applied network profile (${res.network_profile.bandwidthMbps} Mbps, ${res.network_profile.latencyMs} ms) to ${activeExperiment.id}.`);
    } catch (err) {
      setExperimentError(err.message || "Could not update network profile.");
    }
  };

  const measuredRuns = useMemo(() => runs.filter((r) => Boolean(r.metrics)), [runs]);
  const title = pageTitles[active];

  return (
    <div className="min-h-screen bg-imdb-black text-imdb-white lg:flex">
      <Sidebar active={active} onChange={setActive} />
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between border-b border-imdb-line bg-[#161616]/95 px-5 backdrop-blur sm:px-8">
          <div>
            <p className="mono text-[9px] uppercase tracking-[.18em] text-imdb-silver">STREAMING RESEARCH WORKSPACE</p>
            <p className="mt-1 text-sm font-semibold">{title[0]}</p>
          </div>
          <div className="flex items-center gap-3">
            {activeExperiment && (
              <span className="mono hidden rounded-md border border-imdb-line bg-[#1f1f1f] px-2.5 py-1 text-[10px] text-imdb-silver sm:inline-block">
                {activeExperiment.id} · {activeExperiment.algorithm}
              </span>
            )}
            <div className="flex items-center gap-2 rounded-full border border-imdb-line bg-[#202020] px-3 py-1.5">
              <span className={`h-2 w-2 rounded-full ${config.useMockApi ? "bg-imdb-gold" : "bg-emerald-400"}`} />
              <span className="mono text-[10px] text-imdb-silver">{config.useMockApi ? "LOCAL MODE" : "API MODE"}</span>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1520px] px-5 py-6 sm:px-8 sm:py-8">
          <SectionHeading
            eyebrow="WORKSPACE"
            title={title[0]}
            description={title[1]}
            action={<div className="mono flex items-center gap-2 text-[10px] text-imdb-silver"><ShieldCheck size={14} className="text-imdb-gold" />{config.apiBaseUrl}</div>}
          />

          {active === "studio" && (
            <div className="grid items-start gap-5 2xl:grid-cols-[minmax(300px,.82fr)_minmax(0,1.18fr)]">
              <div className="space-y-5">
                <Panel className="overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-imdb-line px-5 py-4">
                    <div>
                      <h3 className="text-sm font-bold">Video source</h3>
                      <p className="mt-1 text-xs text-imdb-silver">Upload a local file or choose an HLS manifest.</p>
                    </div>
                    <span className="mono rounded-md bg-[#302b18] px-2.5 py-1 text-[10px] text-imdb-gold">SOURCE 01</span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <div className="mb-4 flex gap-2">
                      <button onClick={() => { setSourceMode("file"); setFileError(""); }} className={`rounded-lg px-3 py-2 text-xs font-semibold ${sourceMode === "file" ? "bg-imdb-gold text-imdb-black" : "bg-[#303030] text-imdb-silver hover:text-white"}`}><FileVideo size={14} className="mr-2 inline" />Local video</button>
                      <button onClick={() => { setSourceMode("hls"); setFileError(""); }} className={`rounded-lg px-3 py-2 text-xs font-semibold ${sourceMode === "hls" ? "bg-imdb-gold text-imdb-black" : "bg-[#303030] text-imdb-silver hover:text-white"}`}><Link2 size={14} className="mr-2 inline" />HLS URL</button>
                    </div>
                    {sourceMode === "file" ? (
                      <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); selectFile(e.dataTransfer.files?.[0]); }} className="rounded-lg border border-dashed border-[#555] bg-[#191919] px-4 py-6 text-center transition-colors hover:border-imdb-gold/70">
                        <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-[#302b18] text-imdb-gold"><CloudUpload size={21} /></div>
                        <p className="text-sm font-semibold">Drop your video here</p>
                        <p className="mt-1 text-xs text-imdb-silver">MP4, WebM, MOV, MKV or OGG · up to {config.maxUploadMb} MB</p>
                        <button onClick={() => inputRef.current?.click()} className="mt-4 rounded-lg bg-imdb-gold px-4 py-2.5 text-xs font-bold text-imdb-black hover:bg-[#ffda45]">Choose video</button>
                        <input ref={inputRef} type="file" accept="video/mp4,video/webm,video/quicktime,video/x-matroska,video/ogg,.mp4,.webm,.mov,.mkv,.ogv,.ogg" className="hidden" onChange={(e) => selectFile(e.target.files?.[0])} />
                      </div>
                    ) : (
                      <div className="rounded-lg border border-imdb-line bg-[#191919] p-4">
                        <FieldLabel>HLS manifest URL (.m3u8)</FieldLabel>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input value={hlsInput} onChange={(e) => setHlsInput(e.target.value)} placeholder="https://example.com/stream/master.m3u8" className="min-w-0 flex-1 rounded-lg border border-imdb-line bg-[#111] px-3 py-3 text-xs text-white placeholder:text-[#666]" />
                          <button onClick={applyHls} className="rounded-lg bg-imdb-gold px-4 py-3 text-xs font-bold text-imdb-black">Use HLS URL</button>
                        </div>
                        <p className="mt-2 text-[11px] text-imdb-silver">The HLS source is kept separate from your uploaded local file.</p>
                      </div>
                    )}
                    {fileError && <p role="alert" className="mt-3 flex items-center gap-2 text-xs text-red-300"><AlertCircle size={14} />{fileError}</p>}
                    {file && sourceMode === "file" && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-imdb-line bg-[#1a1a1a] p-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <FileVideo size={18} className="shrink-0 text-imdb-gold" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{file.name}</p>
                            <p className="mono mt-1 text-[10px] text-imdb-silver">{(file.size / 1024 / 1024).toFixed(1)} MB · {file.type || "video file"}</p>
                          </div>
                        </div>
                        <button onClick={() => { setFile(null); if (inputRef.current) inputRef.current.value = ""; setNotice("Local video removed."); }} className="text-xs text-imdb-silver hover:text-red-300">Remove</button>
                      </div>
                    )}
                    {source && (
                      <div className="mt-4 overflow-hidden rounded-lg border border-imdb-line">
                        <VideoPlayer source={source} title={source.name} />
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1b1b1b] px-3 py-2.5">
                          <span className="flex min-w-0 items-center gap-2 text-xs text-imdb-white"><span className="h-2 w-2 rounded-full bg-emerald-400" /> <span className="truncate">{source.name}</span></span>
                          <span className="mono text-[9px] uppercase text-imdb-silver">{source.kind === "hls" ? "HLS SOURCE" : "LOCAL SOURCE"}</span>
                        </div>
                      </div>
                    )}
                    <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-imdb-silver"><CircleHelp size={14} className="mt-0.5 shrink-0" />Starting an experiment uploads the video once, transcodes 360p/480p/720p/1080p renditions, packages HLS, and analyzes segment complexity.</p>
                  </div>
                </Panel>

                <Panel className="p-5">
                  <div className="mb-4 flex items-center gap-2"><Settings2 size={17} className="text-imdb-gold" /><h3 className="text-sm font-bold">Experiment configuration</h3></div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2"><FieldLabel>Experiment name</FieldLabel><input value={experimentName} onChange={(e) => setExperimentName(e.target.value)} className="w-full rounded-lg border border-imdb-line bg-[#171717] px-3 py-3 text-sm" /></div>
                    <div>
                      <FieldLabel>ABR algorithm</FieldLabel>
                      <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value)} className="w-full rounded-lg border border-imdb-line bg-[#171717] px-3 py-3 text-sm">
                        <option value="streamwise">StreamWise controller</option>
                        <option value="conventional">Conventional ABR</option>
                      </select>
                    </div>
                    <div>
                      <FieldLabel>Viewer preference</FieldLabel>
                      <select value={viewerMode} onChange={(e) => setViewerMode(e.target.value)} className="w-full rounded-lg border border-imdb-line bg-[#171717] px-3 py-3 text-sm">
                        <option value="balanced">Balanced</option>
                        <option value="quality_first">Quality first</option>
                        <option value="data_saver">Data saver</option>
                      </select>
                    </div>
                  </div>
                </Panel>
              </div>

              <div className="space-y-5">
                <Panel className="p-5">
                  <div className="mb-4 flex items-center gap-2"><Wifi size={17} className="text-imdb-blue" /><h3 className="text-sm font-bold">Network profile</h3></div>
                  <div className="mb-4"><FieldLabel>Profile name</FieldLabel><input value={network.name} onChange={(e) => setNetwork({ ...network, name: e.target.value })} className="w-full rounded-lg border border-imdb-line bg-[#171717] px-3 py-2.5 text-xs" /></div>
                  <div className="space-y-5">
                    <div><div className="mb-2 flex justify-between"><FieldLabel>Bandwidth</FieldLabel><span className="mono text-xs text-imdb-blue">{network.bandwidthMbps} Mbps</span></div><input aria-label="Bandwidth Mbps" type="range" min="0.5" max="25" step="0.5" value={network.bandwidthMbps} onChange={(e) => setNetwork({ ...network, bandwidthMbps: Number(e.target.value) })} className="range-gold w-full" /></div>
                    <div><div className="mb-2 flex justify-between"><FieldLabel>Latency</FieldLabel><span className="mono text-xs text-imdb-blue">{network.latencyMs} ms</span></div><input aria-label="Latency milliseconds" type="range" min="0" max="500" step="10" value={network.latencyMs} onChange={(e) => setNetwork({ ...network, latencyMs: Number(e.target.value) })} className="range-gold w-full" /></div>
                    <div><div className="mb-2 flex justify-between"><FieldLabel>Packet loss</FieldLabel><span className="mono text-xs text-imdb-blue">{network.packetLossPct}%</span></div><input aria-label="Packet loss percentage" type="range" min="0" max="10" step="0.5" value={network.packetLossPct} onChange={(e) => setNetwork({ ...network, packetLossPct: Number(e.target.value) })} className="range-gold w-full" /></div>
                  </div>
                  <div className="mt-5 rounded-lg border border-[#25434b] bg-[#10232a] p-3">
                    <p className="flex items-center gap-2 text-xs font-semibold text-imdb-blue"><Radio size={14} />Backend traffic shaping enabled</p>
                    <p className="mt-1 text-[11px] leading-5 text-[#a8c3cb]">Uploaded experiment streams are served through <code className="text-white">/api/experiments/&lt;id&gt;/hls/...</code> with real HTTP bandwidth pacing, latency, and packet-loss delays.</p>
                  </div>
                </Panel>

                <Panel className="p-5">
                  <h3 className="text-sm font-bold">Ready to run?</h3>
                  <div className="mt-3 space-y-2 text-xs text-imdb-silver">
                    <p className="flex items-center gap-2"><Check size={14} className="text-imdb-gold" /> Source upload, transcode &amp; HLS packaging</p>
                    <p className="flex items-center gap-2"><Check size={14} className="text-imdb-gold" /> Content understanding &amp; ABR allocation</p>
                    <p className="flex items-center gap-2"><Check size={14} className="text-imdb-gold" /> Network shaping &amp; real QoE measurement</p>
                  </div>
                  {experimentError && <p role="alert" className="mt-4 flex items-center gap-2 text-xs text-red-300"><AlertCircle size={14} />{experimentError}</p>}
                  <button onClick={startExperiment} disabled={busy || !source} className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-imdb-gold px-4 py-3.5 text-sm font-extrabold text-imdb-black transition hover:bg-[#ffda45] disabled:cursor-not-allowed disabled:opacity-40">
                    {busy ? <Loader2 size={17} className="animate-spin" /> : <Play size={16} fill="currentColor" />}
                    {busy ? (setupStage || "Preparing experiment...") : "Start experiment setup"}
                  </button>
                  <p className="mt-2 text-center text-[10px] text-imdb-silver">{config.useMockApi ? "Local preparation only · set VITE_USE_MOCK_API=false for backend" : "Uploads video, runs backend pipeline, and opens Playback lab"}</p>
                </Panel>
              </div>
            </div>
          )}

          {active === "playback" && (
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
              <Panel className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-imdb-line px-5 py-4">
                  <div>
                    <h3 className="text-sm font-bold">Playback monitor</h3>
                    <p className="mt-1 text-xs text-imdb-silver">
                      {activeExperiment ? `Measuring run ${activeExperiment.id} (${activeExperiment.algorithm})` : "The currently selected source is used without substitution."}
                    </p>
                  </div>
                  {activeExperiment && (
                    <span className="mono rounded-md bg-[#302b18] px-2.5 py-1 text-[10px] uppercase text-imdb-gold">
                      {activeExperiment.status}
                    </span>
                  )}
                </div>
                <VideoPlayer
                  source={playbackSource}
                  title={playbackSource?.name}
                  experiment={activeExperiment}
                  autoPlay={Boolean(activeExperiment?.manifest_url)}
                  onTelemetry={setLiveTelemetry}
                  onDecisionsUpdate={handleDecisionsUpdate}
                  onMeasureFlush={handleMeasureFlush}
                />
                <div className="grid grid-cols-2 gap-3 border-t border-imdb-line bg-[#181818] p-4 sm:grid-cols-4">
                  <div><p className="mono text-[10px] text-imdb-silver">RENDITION</p><p className="mt-1 text-sm font-bold text-imdb-gold">{liveTelemetry?.activeRendition || "-"}</p></div>
                  <div><p className="mono text-[10px] text-imdb-silver">AVG BITRATE</p><p className="mt-1 text-sm font-bold">{liveTelemetry?.avg_bitrate_kbps ? `${Math.round(liveTelemetry.avg_bitrate_kbps)} kbps` : "-"}</p></div>
                  <div><p className="mono text-[10px] text-imdb-silver">THROUGHPUT</p><p className="mt-1 text-sm font-bold text-imdb-blue">{liveTelemetry?.estimated_throughput_kbps ? `${Math.round(liveTelemetry.estimated_throughput_kbps)} kbps` : "-"}</p></div>
                  <div><p className="mono text-[10px] text-imdb-silver">BUFFER / STALLS</p><p className="mt-1 text-sm font-bold">{liveTelemetry ? `${liveTelemetry.bufferedAhead}s · ${liveTelemetry.rebuffer_count} stalls` : "-"}</p></div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-imdb-line p-4">
                  <span className="truncate text-xs text-imdb-silver">{playbackSource?.url || "No source selected"}</span>
                  <div className="flex gap-4">
                    {activeExperiment?.metrics && (
                      <button onClick={() => setActive("analytics")} className="text-xs font-semibold text-emerald-400">
                        View analytics <ChevronRight className="ml-1 inline" size={14} />
                      </button>
                    )}
                    <button onClick={() => setActive("studio")} className="text-xs font-semibold text-imdb-gold">
                      Change source <ChevronRight className="ml-1 inline" size={14} />
                    </button>
                  </div>
                </div>
              </Panel>

              <Panel className="p-5">
                <h3 className="text-sm font-bold">Experiment details</h3>
                <div className="mt-4 space-y-4 text-xs">
                  <div><p className="text-imdb-silver">Experiment</p><p className="mt-1 font-semibold">{activeExperiment?.name || "Preview only"}</p></div>
                  <div><p className="text-imdb-silver">ABR mode</p><p className="mt-1 font-semibold uppercase">{activeExperiment?.algorithm || algorithm}</p></div>
                  <div><p className="text-imdb-silver">Network profile</p><p className="mt-1 font-semibold">{(activeExperiment?.network_profile || network).name} · {(activeExperiment?.network_profile || network).bandwidthMbps} Mbps · {(activeExperiment?.network_profile || network).latencyMs} ms · {(activeExperiment?.network_profile || network).packetLossPct}% loss</p></div>
                  <div><p className="text-imdb-silver">Segments loaded</p><p className="mono mt-1 font-semibold">{liveTelemetry?.segments_loaded ?? activeExperiment?.metrics?.segments_loaded ?? 0}</p></div>
                  <div><p className="text-imdb-silver">Transferred</p><p className="mono mt-1 font-semibold">{formatBytes(liveTelemetry?.total_bytes_transferred ?? activeExperiment?.metrics?.total_bytes_transferred ?? 0)}</p></div>
                  {activeExperiment && !activeExperiment.isMock && (
                    <button onClick={applyNetworkToActive} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-imdb-line bg-[#282828] px-3 py-2 text-xs font-semibold hover:border-imdb-gold">
                      <RefreshCw size={13} /> Apply studio network sliders
                    </button>
                  )}
                </div>
              </Panel>
            </div>
          )}

          {active === "intelligence" && (
            activeExperiment?.adapted_segments?.length ? (
              <Panel className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-imdb-line px-5 py-4">
                  <div>
                    <h3 className="text-sm font-bold">Segment intelligence · {activeExperiment.name}</h3>
                    <p className="mt-1 text-xs text-imdb-silver">
                      Algorithm: <span className="font-semibold text-white">{activeExperiment.algorithm}</span> · Viewer mode: <span className="font-semibold text-white">{activeExperiment.viewer_mode}</span>
                    </p>
                  </div>
                  {activeExperiment.decision_summary && (
                    <span className="mono rounded-md bg-[#10232a] px-3 py-1.5 text-[10px] text-imdb-blue">
                      Budget used: {Math.round(activeExperiment.decision_summary.used_kbit || 0)} / {Math.round(activeExperiment.decision_summary.window_budget_kbit || 0)} kbit
                    </span>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-imdb-line bg-[#191919] text-[10px] uppercase tracking-wider text-imdb-silver">
                      <tr>
                        <th className="px-4 py-3">Segment</th>
                        <th className="px-4 py-3">Content Type</th>
                        <th className="px-4 py-3">Importance</th>
                        <th className="px-4 py-3">Complexity</th>
                        <th className="px-4 py-3">Text Density</th>
                        <th className="px-4 py-3">Selected Rendition</th>
                        <th className="px-4 py-3">Decision Rationale</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-imdb-line">
                      {activeExperiment.adapted_segments.map((seg, idx) => {
                        const dec = activeExperiment.decisions?.[idx];
                        return (
                          <tr key={seg.segment_id} className="hover:bg-[#252525]">
                            <td className="mono px-4 py-3 font-semibold text-imdb-white">{seg.segment_id}<div className="text-[10px] text-imdb-silver">{Number(seg.duration_s).toFixed(2)}s</div></td>
                            <td className="px-4 py-3">{seg.content_type_hint}</td>
                            <td className="mono px-4 py-3 text-imdb-gold">{Number(seg.importance_score).toFixed(3)}</td>
                            <td className="mono px-4 py-3">{Number(seg.visual_complexity).toFixed(3)}</td>
                            <td className="mono px-4 py-3">{Number(seg.text_density).toFixed(3)}</td>
                            <td className="px-4 py-3"><span className="mono rounded bg-[#302b18] px-2 py-1 text-[11px] font-bold text-imdb-gold">{dec?.rendition_id || "-"}</span> <span className="mono ml-1 text-[10px] text-imdb-silver">{dec?.bitrate_kbps ? `${Math.round(dec.bitrate_kbps)} kbps` : ""}</span></td>
                            <td className="max-w-md px-4 py-3 text-[11px] leading-5 text-imdb-silver">{dec?.explanation?.human || "-"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Panel>
            ) : (
              <Panel className="p-6">
                <div className="mx-auto max-w-xl py-10 text-center">
                  <Layers3 size={30} className="mx-auto text-imdb-gold" />
                  <h3 className="mt-4 text-lg font-bold">No segment intelligence yet</h3>
                  <p className="mt-2 text-sm leading-6 text-imdb-silver">
                    {activeExperiment?.notes || "Upload a video and start an experiment in Experiment studio to inspect per-segment importance scores and controller rendition decisions."}
                  </p>
                </div>
              </Panel>
            )
          )}

          {active === "analytics" && (
            activeExperiment?.metrics ? (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Panel className="p-4"><p className="mono text-[10px] text-imdb-silver">MEASURED QOE SCORE</p><p className="mt-2 text-2xl font-extrabold text-imdb-gold">{activeExperiment.metrics.qoe_score ?? "-"}<span className="text-xs font-normal text-imdb-silver"> / 100</span></p></Panel>
                  <Panel className="p-4"><p className="mono text-[10px] text-imdb-silver">AVG BITRATE</p><p className="mt-2 text-2xl font-extrabold">{Math.round(activeExperiment.metrics.avg_bitrate_kbps)} <span className="text-xs font-normal text-imdb-silver">kbps</span></p></Panel>
                  <Panel className="p-4"><p className="mono text-[10px] text-imdb-silver">REBUFFERING</p><p className="mt-2 text-2xl font-extrabold text-imdb-blue">{activeExperiment.metrics.rebuffer_count} <span className="text-xs font-normal text-imdb-silver">stalls ({activeExperiment.metrics.rebuffer_duration_s}s)</span></p></Panel>
                  <Panel className="p-4"><p className="mono text-[10px] text-imdb-silver">DATA TRANSFERRED</p><p className="mt-2 text-2xl font-extrabold">{formatBytes(activeExperiment.metrics.total_bytes_transferred)}</p><p className="mt-1 text-[11px] text-imdb-silver">{activeExperiment.metrics.quality_switches} quality switches · avg buf {activeExperiment.metrics.avg_buffer_s}s</p></Panel>
                </div>

                {activeExperiment.segment_events?.length > 0 && (
                  <Panel className="overflow-hidden">
                    <div className="border-b border-imdb-line px-5 py-4">
                      <h3 className="text-sm font-bold">Measured segment downloads</h3>
                      <p className="mt-1 text-xs text-imdb-silver">Real HTTP segment download sizes, timings, and measured throughput from playback.</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-imdb-line bg-[#191919] text-[10px] uppercase tracking-wider text-imdb-silver">
                          <tr>
                            <th className="px-4 py-3">Segment</th>
                            <th className="px-4 py-3">Rendition</th>
                            <th className="px-4 py-3">Bitrate</th>
                            <th className="px-4 py-3">Bytes</th>
                            <th className="px-4 py-3">Download ms</th>
                            <th className="px-4 py-3">Throughput</th>
                            <th className="px-4 py-3">Buffer</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-imdb-line">
                          {activeExperiment.segment_events.map((ev, i) => (
                            <tr key={`${ev.segment_id || i}-${i}`} className="hover:bg-[#252525]">
                              <td className="mono px-4 py-2.5">{ev.segment_id || `seg_${i}`}</td>
                              <td className="mono px-4 py-2.5 text-imdb-gold">{ev.rendition_id || "-"}</td>
                              <td className="mono px-4 py-2.5">{ev.bitrate_kbps ? `${Math.round(ev.bitrate_kbps)} kbps` : "-"}</td>
                              <td className="mono px-4 py-2.5">{formatBytes(ev.bytes_loaded)}</td>
                              <td className="mono px-4 py-2.5">{Math.round(ev.download_ms)} ms</td>
                              <td className="mono px-4 py-2.5 text-imdb-blue">{Math.round(ev.throughput_kbps)} kbps</td>
                              <td className="mono px-4 py-2.5">{Number(ev.buffer_s).toFixed(2)}s</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                )}

                {measuredRuns.length > 1 && (
                  <Panel className="overflow-hidden">
                    <div className="border-b border-imdb-line px-5 py-4">
                      <h3 className="text-sm font-bold">Measured run comparison</h3>
                      <p className="mt-1 text-xs text-imdb-silver">Side-by-side comparison across recorded experiment runs.</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-imdb-line bg-[#191919] text-[10px] uppercase tracking-wider text-imdb-silver">
                          <tr>
                            <th className="px-4 py-3">Experiment</th>
                            <th className="px-4 py-3">Algorithm</th>
                            <th className="px-4 py-3">Network</th>
                            <th className="px-4 py-3">QoE</th>
                            <th className="px-4 py-3">Avg Bitrate</th>
                            <th className="px-4 py-3">Stalls</th>
                            <th className="px-4 py-3">Switches</th>
                            <th className="px-4 py-3">Bytes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-imdb-line">
                          {measuredRuns.map((run) => (
                            <tr key={run.id} className="hover:bg-[#252525]">
                              <td className="px-4 py-3 font-semibold">{run.name}</td>
                              <td className="mono px-4 py-3 text-imdb-gold">{run.algorithm}</td>
                              <td className="mono px-4 py-3">{run.network_profile?.bandwidthMbps} Mbps / {run.network_profile?.latencyMs} ms</td>
                              <td className="mono px-4 py-3 font-bold">{run.metrics.qoe_score ?? "-"}</td>
                              <td className="mono px-4 py-3">{Math.round(run.metrics.avg_bitrate_kbps)} kbps</td>
                              <td className="mono px-4 py-3">{run.metrics.rebuffer_count} ({run.metrics.rebuffer_duration_s}s)</td>
                              <td className="mono px-4 py-3">{run.metrics.quality_switches}</td>
                              <td className="mono px-4 py-3">{formatBytes(run.metrics.total_bytes_transferred)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                )}
              </div>
            ) : (
              <Panel className="p-6">
                <div className="mx-auto max-w-xl py-10 text-center">
                  <Gauge size={30} className="mx-auto text-imdb-gold" />
                  <h3 className="mt-4 text-lg font-bold">No measured results yet</h3>
                  <p className="mt-2 text-sm leading-6 text-imdb-silver">
                    {activeExperiment
                      ? "Play the experiment stream in Playback lab to record real segment downloads, throughput, buffer levels, and QoE metrics."
                      : "Analytics will populate after you create an experiment and play it in Playback lab."}
                  </p>
                  {activeExperiment && (
                    <button onClick={() => setActive("playback")} className="mt-5 rounded-lg bg-imdb-gold px-4 py-2.5 text-xs font-bold text-imdb-black">
                      Open Playback lab
                    </button>
                  )}
                </div>
              </Panel>
            )
          )}

          {active === "archive" && (
            <Panel className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-imdb-line px-5 py-4">
                <h3 className="text-sm font-bold">Experiment runs</h3>
                <div className="flex items-center gap-3">
                  <span className="mono text-[10px] text-imdb-silver">{runs.length} SAVED RUNS</span>
                  {!config.useMockApi && (
                    <button onClick={refreshArchive} disabled={loadingRuns} className="flex items-center gap-1 rounded border border-imdb-line px-2.5 py-1 text-[11px] text-imdb-silver hover:text-white">
                      <RefreshCw size={12} className={loadingRuns ? "animate-spin" : ""} /> Refresh
                    </button>
                  )}
                </div>
              </div>
              {runs.length ? (
                <div className="divide-y divide-imdb-line">
                  {runs.map((run) => {
                    const isSelected = activeExperiment?.id === run.id;
                    return (
                      <div key={run.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${isSelected ? "bg-[#262319]" : ""}`}>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{run.name}</p>
                          <p className="mono mt-1 truncate text-[10px] text-imdb-silver">
                            {run.id} · {run.source?.file_name || run.source?.manifest_url || run.sourceName} · {run.algorithm} · {run.network_profile?.bandwidthMbps ?? "-"} Mbps
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#302b18] px-2.5 py-1 text-[10px] text-imdb-gold">{run.status}</span>
                          {!run.isMock && (
                            <>
                              <button onClick={() => { setActiveExperiment(run); setActive("playback"); }} className="rounded border border-imdb-line px-2.5 py-1 text-[11px] hover:border-imdb-gold">Play</button>
                              <button onClick={() => { setActiveExperiment(run); setActive("analytics"); }} className="rounded border border-imdb-line px-2.5 py-1 text-[11px] hover:border-imdb-gold">Metrics</button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-14 text-center">
                  <Archive size={26} className="mx-auto text-imdb-silver" />
                  <p className="mt-3 text-sm font-semibold">No experiments saved yet</p>
                  <p className="mt-1 text-xs text-imdb-silver">Created experiments will appear here.</p>
                </div>
              )}
            </Panel>
          )}

          {notice && (
            <div role="status" className="mt-5 flex items-start gap-2 rounded-lg border border-[#51451c] bg-[#252114] px-4 py-3 text-xs leading-5 text-[#e9d88e]">
              <Check size={15} className="mt-0.5 shrink-0" />
              {notice}
              <button onClick={() => setNotice("")} className="ml-auto text-[#b9a65b] hover:text-white" aria-label="Dismiss notice">×</button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
