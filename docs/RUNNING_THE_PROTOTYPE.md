# Running the StreamWise Prototype

This guide runs the FastAPI backend and the React/Vite frontend on Windows with PowerShell.

The repository has two related playback surfaces:

- The React app at `http://localhost:5173/` is a local experiment workspace. Local file preview uses a browser object URL and does not upload the file.
- The backend playback page at `http://localhost:8000/player` exercises the working HLS and adaptive-decision prototype after a video has been processed.

## Prerequisites

Run these checks from PowerShell:

```powershell
python --version
node --version
npm --version
ffmpeg -version
ffprobe -version
python -c "import scenedetect; print(scenedetect.__version__)"
where.exe tesseract
```

The documented requirements are Python 3.11+, Node 18.18+, and npm 9+. This checkout was verified with Python 3.10.11, Node 24.14.0, npm 11.9.0, and FFmpeg/FFprobe 9.0.2. FFmpeg and FFprobe are required for upload metadata, transcoding, and HLS packaging.

Tesseract is optional. If it is unavailable, content analysis falls back to OpenCV text-region analysis. Set `TESSERACT_CMD` only when using a non-default Tesseract installation.

## One-time setup

From the repository root:

```powershell
python -m pip install -r backend\requirements.txt
Set-Location frontend
npm install
Set-Location ..
Copy-Item frontend\.env.example frontend\.env
```

The frontend environment should contain:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK_API=true
VITE_MAX_UPLOAD_MB=500
```

Keep `VITE_USE_MOCK_API=true` for the current React workspace. API mode calls the proposed `/api/experiments` route, which is not implemented by the backend prototype yet.

## Start the servers

Before starting, confirm both ports are free:

```powershell
Get-NetTCPConnection -LocalPort 5173,8000 -ErrorAction SilentlyContinue
```

Use two PowerShell terminals.

Terminal 1, from the repository root:

```powershell
python -m uvicorn backend.app.main:app --port 8000
```

A healthy backend prints `Application startup complete` and listens on `http://127.0.0.1:8000`. Check it with:

```powershell
Invoke-RestMethod http://localhost:8000/api/health
Invoke-WebRequest http://localhost:8000/docs -UseBasicParsing
```

Terminal 2, from the repository root:

```powershell
Set-Location frontend
npm run dev
```

Vite should print a local URL on port 5173. Open [http://localhost:5173/](http://localhost:5173/).

## React UI walkthrough

The sidebar contains five screens:

### Experiment studio

This is the initial screen. It provides:

- Local video selection for MP4, WebM, MOV, or OGG preview.
- An HLS URL field for an existing `.m3u8` manifest.
- Experiment name and ABR algorithm controls.
- Bandwidth, latency, and packet-loss sliders.
- `Start experiment setup`, which records a local session while `VITE_USE_MOCK_API=true`.

The network sliders are configuration values only; they do not throttle browser traffic. The local file is not uploaded to FastAPI by this screen.

### Playback lab

Shows the selected source in the same native video/Shaka Player component and displays the source type, selected source, and network profile.

### Segment intelligence

Shows an integration placeholder. It does not currently fetch segment decisions.

### Analytics

Shows a placeholder explaining that measured QoE, bytes, bitrate, and rebuffering data are not available yet.

### Experiment archive

Shows experiment runs created in the current browser session. It is not persistent backend history.

## Run the working backend playback flow

The React app does not currently perform the backend upload/transcode flow. Use the backend API to prepare a video, then paste the resulting HLS URL into the React HLS URL field or use the dedicated backend player.

### 1. Generate a short test clip

This creates a temporary five-second MP4 outside the repository:

```powershell
$clip = Join-Path $env:TEMP "streamwise-test.mp4"
ffmpeg -y -v error `
  -f lavfi -i "testsrc=duration=5:size=640x360:rate=30" `
  -f lavfi -i "sine=frequency=880:duration=5" `
  -c:v libx264 -preset ultrafast -pix_fmt yuv420p `
  -c:a aac -t 5 $clip
Test-Path $clip
```

The final command should print `True`.

### 2. Upload, transcode, package HLS, and analyze

Run these commands while the backend is running:

```powershell
$base = "http://localhost:8000"
$upload = curl.exe -sS -X POST "$base/api/videos/upload" `
  -F "file=@$clip;type=video/mp4" | ConvertFrom-Json
$videoId = $upload.video_id
$videoId

Invoke-RestMethod -Method Post "$base/api/videos/$videoId/transcode"
Invoke-RestMethod -Method Post "$base/api/videos/$videoId/hls"
Invoke-RestMethod -Method Post "$base/analysis/analyze/$videoId"

$hlsStatus = Invoke-RestMethod -Method Get "$base/api/videos/$videoId/hls/status"
$hlsStatus.master_playlist_url
```

The successful responses contain, respectively, `video_id`, transcoding rendition information, HLS rendition information, and analyzed segments. The final value is normally a path such as `/api/videos/{video_id}/hls/master.m3u8`.

### 3. Play the HLS stream

In the React app, choose `HLS URL`, paste:

```text
http://localhost:8000/api/videos/{video_id}/hls/master.m3u8
```

and select `Use HLS URL`. The React player uses Shaka Player for HLS.

For the backend adaptive-controller UI, open [http://localhost:8000/player](http://localhost:8000/player), enter the same video ID, and choose `Load Video`. This page calls the HLS status route and the integrated decision route:

```text
GET  /api/videos/{video_id}/hls/status
POST /api/videos/{video_id}/decisions
```

## Demonstrate adaptive quality

Use the backend `/player` page with a prepared video. In browser DevTools:

1. Open the Network tab.
2. Set throttling to `Slow 3G` and continue playback.
3. Observe fragment requests and the player’s adaptive decision status.
4. Change throttling to `No throttling` and continue playback.

The backend player page exposes current/target bitrate, estimated throughput, adaptation mode, last selected rendition, decision status, and the per-segment decision explanation. Rendition changes are scheduled for upcoming HLS fragment boundaries.

The React app does **not** expose those adaptive diagnostics. Its network sliders do not perform real throttling, and its Segment intelligence and Analytics screens are placeholders.

## Troubleshooting

| Symptom | Check |
|---|---|
| Blank page | Confirm Vite is running from `frontend` and open `http://localhost:5173/`; check the Vite terminal for errors. |
| `/src/main.jsx` error | Run `npm install` inside `frontend`, then restart Vite. |
| `Failed to fetch` | Start the backend on port 8000, confirm `VITE_API_BASE_URL=http://localhost:8000`, and restart Vite after changing `.env`. |
| CORS error | Use `http://localhost:5173` or `http://127.0.0.1:5173`; the backend allows both origins. |
| Port already in use | Run `Get-NetTCPConnection -LocalPort 5173,8000 -ErrorAction SilentlyContinue`, then stop the owning process before restarting. |
| `No module named 'backend'` | Start Uvicorn from the repository root, not from `backend`. |
| Missing ffmpeg/ffprobe | Install FFmpeg, ensure both commands work on `PATH`, and restart the backend. |
| Video does not play | Confirm the file format, use a valid HLS master playlist, confirm HLS packaging completed, and check browser CORS/codec support. |

## Known limitations

- The React local-video preview does not upload to FastAPI.
- `frontend/src/services/videoService.js` currently targets `/api/videos`, while the implemented backend upload route is `/api/videos/upload`.
- API mode targets proposed `/api/experiments`, `/api/network/configure`, `/api/decisions`, and `/api/metrics` routes that are not implemented.
- The React experiment archive is session-local.
- Network profile sliders do not shape traffic.
- Segment intelligence and Analytics do not yet display backend data.
- The repository contains decision JSON examples, but no sample video. Generate the temporary clip above.
- Real throttling and browser console output require a browser environment; the command-line checks do not verify them.

## Verification checklist for this checkout

- [x] Python, Node, npm, FFmpeg, and FFprobe version checks ran successfully.
- [x] The five-second FFmpeg test-clip command succeeded.
- [x] `npm install` completed successfully from the cached dependencies.
- [x] `npm run build` completed successfully.
- [x] Vite served the React page on port 5173 when host access was allowed.
- [x] The browser rendered the React workspace and all five sidebar screens were present in the accessibility tree.
- [ ] Browser Console was not directly readable from the available browser session.
- [ ] Backend API calls on port 8000 could not be freshly re-run at the end of verification because Windows returned `Errno 10048` on a second bind; the same backend routes previously returned 200 in the repository smoke test.
- [x] Backend route names and response fields were verified against OpenAPI and source.
- [ ] Real DevTools throttling was not exercised in this environment.
