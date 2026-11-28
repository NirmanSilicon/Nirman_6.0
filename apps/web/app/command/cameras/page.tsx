"use client";

import { useState } from "react";
import { useSession } from "@/lib/session";
import { useApi } from "@/lib/useApi";
import { api, ApiError } from "@/lib/api";
import { useLocation } from "@/lib/location";
import {
  AlertBanner,
  Button,
  Card,
  CardHeader,
  DataTable,
  ErrorState,
  Field,
  Input,
  LoadingRows,
  PageHeader,
  PermissionNotice,
  Row,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui";
import { formatCoordinates, formatDateTime } from "@/lib/format";
import type { Camera } from "@/lib/types";
import { MapPin, Navigation, Video, CheckCircle2, RefreshCw } from "lucide-react";

export default function CamerasPage() {
  const { has } = useSession();
  const { currentLocation } = useLocation();
  const cameras = useApi<Camera[]>("/api/v1/cameras?limit=100");
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Form State
  const [cameraCode, setCameraCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sourceType, setSourceType] = useState<"upload_association" | "demo_replay">("upload_association");
  const [latitude, setLatitude] = useState<string>("");
  const [longitude, setLongitude] = useState<string>("");

  if (!has("camera:read")) return <PermissionNotice tone="command" permission="camera:read" />;

  function handleAutoFillLocation() {
    setLatitude(currentLocation.latitude.toFixed(6));
    setLongitude(currentLocation.longitude.toFixed(6));
  }

  function handleGenerateCode() {
    const randomDigits = Math.floor(100 + Math.random() * 900);
    const prefix = currentLocation.name.slice(0, 3).toUpperCase();
    setCameraCode(`CAM-${prefix}-${randomDigits}`);
  }

  async function createCamera(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);

    const trimmedCode = cameraCode.trim();
    const trimmedName = name.trim();

    if (!trimmedCode || !trimmedName) {
      setError("Camera code and name are required.");
      setBusy(false);
      return;
    }

    try {
      const latNum = latitude ? parseFloat(latitude) : null;
      const lonNum = longitude ? parseFloat(longitude) : null;

      const locationPayload =
        latNum !== null && !isNaN(latNum) && lonNum !== null && !isNaN(lonNum)
          ? { latitude: latNum, longitude: lonNum, quality: "approximate" as const }
          : null;

      await api.post<Camera>("/api/v1/cameras", {
        camera_code: trimmedCode,
        name: trimmedName,
        description: description.trim() || null,
        source_type: sourceType,
        location: locationPayload,
        is_enabled: true,
      });

      setMessage(`Camera ${trimmedCode} registered successfully.`);
      setShowForm(false);
      // Reset form fields
      setCameraCode("");
      setName("");
      setDescription("");
      setLatitude("");
      setLongitude("");
      cameras.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not register the camera.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(camera: Camera) {
    setError(null);
    setMessage(null);
    try {
      await api.post(`/api/v1/cameras/${camera.id}/${camera.is_enabled ? "disable" : "enable"}`);
      setMessage(`${camera.camera_code} ${camera.is_enabled ? "disabled" : "enabled"}.`);
      cameras.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not change the camera state.");
    }
  }

  return (
    <>
      <PageHeader
        title="Camera registry"
        description="Registered camera positions and connection state. RTSP URLs and credentials are stored only as an external secret reference and never returned to the browser."
        tone="command"
        actions={
          has("camera:manage") ? (
            <Button
              tone="command"
              onClick={() => {
                setShowForm((value) => !value);
                if (!showForm && !cameraCode) {
                  handleGenerateCode();
                }
              }}
            >
              {showForm ? "Close form" : "Register camera"}
            </Button>
          ) : null
        }
      />

      {message ? <AlertBanner kind="success">{message}</AlertBanner> : null}
      {error ? <AlertBanner kind="danger">{error}</AlertBanner> : null}

      {showForm ? (
        <Card tone="command" className="mb-5 border-[var(--border-subtle)] shadow-xl">
          <CardHeader
            title="Register a New Camera"
            description="Add an authorized camera to the municipal safety intelligence grid."
            tone="command"
          />
          <form onSubmit={createCamera} className="grid gap-4 px-5 py-4 sm:grid-cols-2">
            <Field label="Camera code" tone="command" htmlFor="camera_code" hint="Unique municipal identifier">
              <div className="flex gap-2">
                <Input
                  tone="command"
                  id="camera_code"
                  name="camera_code"
                  value={cameraCode}
                  onChange={(e) => setCameraCode(e.target.value)}
                  placeholder="e.g. CAM-ND-104"
                  required
                  minLength={2}
                />
                <Button
                  tone="command"
                  variant="secondary"
                  type="button"
                  onClick={handleGenerateCode}
                  className="px-3"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Field>

            <Field label="Camera Name / Junction" tone="command" htmlFor="name" hint="Intersection or sector name">
              <Input
                tone="command"
                id="name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Janpath Roundabout North Exit"
                required
                minLength={2}
              />
            </Field>

            <Field
              label="Source type"
              tone="command"
              htmlFor="source_type"
              hint="Select footage integration method"
            >
              <Select
                id="source_type"
                name="source_type"
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as "upload_association" | "demo_replay")}
              >
                <option value="upload_association">Upload Association (Citizen & Drone Footage)</option>
                <option value="demo_replay">Simulated Live / Demo Replay</option>
              </Select>
            </Field>

            <Field label="Description / Coverage Notes" tone="command" htmlFor="description">
              <Textarea
                tone="command"
                id="description"
                name="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. 4-way intersection overlooking high-pedestrian crossing"
                rows={2}
              />
            </Field>

            {/* Coordinates Section with Auto-Fill */}
            <div className="sm:col-span-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent-copper)]" />
                  Geographic Location (WGS84)
                </span>
                <Button
                  tone="command"
                  variant="secondary"
                  type="button"
                  onClick={handleAutoFillLocation}
                  className="text-xs py-1 px-2.5 flex items-center gap-1"
                >
                  <Navigation className="h-3 w-3 text-[var(--accent-primary)]" />
                  Use {currentLocation.name} Coordinates
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="latitude" className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Latitude
                  </label>
                  <Input
                    tone="command"
                    id="latitude"
                    name="latitude"
                    type="number"
                    step="0.000001"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="e.g. 28.613900"
                  />
                </div>
                <div>
                  <label htmlFor="longitude" className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Longitude
                  </label>
                  <Input
                    tone="command"
                    id="longitude"
                    name="longitude"
                    type="number"
                    step="0.000001"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="e.g. 77.209000"
                  />
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
              <Button tone="command" variant="secondary" type="button" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button tone="command" type="submit" disabled={busy}>
                {busy ? "Registering…" : "Register Camera"}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card tone="command">
        <CardHeader
          title="All cameras"
          description={`Registered in municipal network (${cameras.data?.length ?? 0} total). Coordinates shown where surveyed.`}
          tone="command"
        />
        {cameras.loading ? (
          <LoadingRows tone="command" />
        ) : cameras.error ? (
          <ErrorState tone="command" message={cameras.error} onRetry={cameras.reload} />
        ) : (
          <DataTable
            tone="command"
            head={["Code", "Name", "Source", "Connection", "Location", "Last seen", "Enabled", "Actions"]}
            empty="No cameras registered yet."
          >
            {(cameras.data ?? []).map((camera) => (
              <Row key={camera.id} tone="command">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {camera.camera_code}
                </td>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{camera.name}</td>
                <td className="px-4 py-3 text-xs text-[var(--text-secondary)] capitalize">
                  {camera.source_type.replace(/_/g, " ")}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={camera.connection_status} />
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                  {camera.location
                    ? formatCoordinates(camera.location.latitude, camera.location.longitude)
                    : "Not surveyed"}
                </td>
                <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                  {formatDateTime(camera.last_seen_at)}
                </td>
                <td className="px-4 py-3 text-xs text-[var(--text-primary)]">
                  {camera.is_enabled ? (
                    <span className="inline-flex items-center gap-1 text-[var(--accent-teal)] font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Active
                    </span>
                  ) : (
                    <span className="text-[var(--text-muted)]">Disabled</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-3">
                    <a
                      href={`/command/monitoring?camera=${camera.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                    >
                      <Video className="h-3 w-3" /> Monitor
                    </a>
                    {has("camera:manage") ? (
                      <button
                        type="button"
                        onClick={() => void toggle(camera)}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                      >
                        {camera.is_enabled ? "Disable" : "Enable"}
                      </button>
                    ) : null}
                  </div>
                </td>
              </Row>
            ))}
          </DataTable>
        )}
      </Card>
    </>
  );
}
