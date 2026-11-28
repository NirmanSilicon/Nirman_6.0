import React, { useEffect, useState } from 'react';
import {
  Bluetooth,
  CheckCircle2,
  ExternalLink,
  Radio,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { localDb, type TransferLogEntry } from '../db/localDb';
import {
  inspectPeerCapabilities,
  type DiscoveredPeer,
  type NearbyPeerManager,
} from '../services/peerTransfer';
import type { ResqReport, UserSession } from '../types/resqnet';
import { serializePeerPacket } from '../utils/reportLogic';

interface NearbyTransferPanelProps {
  session: UserSession;
  reports: ResqReport[];
  peers: DiscoveredPeer[];
  peerManager: NearbyPeerManager | null;
  onRefreshData: () => void;
}

export const NearbyTransferPanel: React.FC<NearbyTransferPanelProps> = ({
  session,
  reports,
  peers,
  peerManager,
  onRefreshData,
}) => {
  const [selectedReportId, setSelectedReportId] = useState<string>(reports[0]?.report_id || '');
  const [scanning, setScanning] = useState(false);
  const [transferLogs, setTransferLogs] = useState<TransferLogEntry[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [bleProbeStatus, setBleProbeStatus] = useState<string | null>(null);
  const [rawTestJson, setRawTestJson] = useState('');

  const capabilities = inspectPeerCapabilities();

  const loadLogs = async () => {
    const logs = await localDb.getTransferLogs();
    setTransferLogs(logs);
  };

  useEffect(() => {
    loadLogs();
  }, [reports]);

  useEffect(() => {
    if (!selectedReportId && reports[0]) {
      setSelectedReportId(reports[0].report_id);
    }
  }, [reports, selectedReportId]);

  const selectedReport = reports.find((r) => r.report_id === selectedReportId) || reports[0];
  const packetPreview = selectedReport
    ? serializePeerPacket(selectedReport, session.deviceId)
    : null;
  const packetBytes = packetPreview ? new Blob([JSON.stringify(packetPreview)]).size : 0;

  const handleScan = () => {
    if (!peerManager) return;
    setScanning(true);
    setStatusNotice('Broadcasting authorized device discovery beacon…');
    peerManager.scanForPeers();
    setTimeout(() => {
      peerManager.scanForPeers();
      setScanning(false);
      setStatusNotice(
        peers.length > 0
          ? `Found ${peers.length} nearby RESQNET device(s).`
          : 'Scan complete. Open a second RESQNET tab below to test two-device transfer.'
      );
    }, 800);
  };

  const handlePair = (deviceId: string) => {
    peerManager?.requestPair(deviceId);
    setStatusNotice(`Paired with authorized nearby device ${deviceId}. Ready to transmit.`);
  };

  const handleSend = async (targetDeviceId: string) => {
    if (!peerManager || !selectedReport) return;
    const { bytes } = await peerManager.sendReportToPeer(targetDeviceId, selectedReport);
    setStatusNotice(
      `Transmitted ${selectedReport.report_id} (${bytes} bytes) to ${targetDeviceId}. Waiting for receiver ACK…`
    );
    await loadLogs();
    onRefreshData();
  };

  const handleWebBleProbe = async () => {
    try {
      const nav = navigator as unknown as {
        bluetooth?: { requestDevice: (opts: unknown) => Promise<{ name?: string; id: string }> };
      };
      if (!nav.bluetooth?.requestDevice) {
        setBleProbeStatus('Web Bluetooth GATT scanner API is unavailable in this browser.');
        return;
      }
      const dev = await nav.bluetooth.requestDevice({ acceptAllDevices: true });
      setBleProbeStatus(`Hardware BLE device selected: ${dev.name || dev.id}.`);
    } catch (err) {
      setBleProbeStatus(
        err instanceof Error
          ? `Web Bluetooth scan cancelled or blocked (${err.message}).`
          : 'Web Bluetooth scan unavailable.'
      );
    }
  };

  const handleTestIncomingPayload = async () => {
    if (!peerManager || !rawTestJson.trim()) return;
    const res = await peerManager.simulateIncomingRawPayload(rawTestJson, 'EXT-BLE-PEER');
    setStatusNotice(
      res.ok
        ? `Receiver validated packet (${res.status === 'DUPLICATE' ? 'duplicate ignored cleanly' : 'stored locally & ACKed'}).`
        : `Receiver rejected packet: ${res.reason}`
    );
    await loadLogs();
    onRefreshData();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Nearby Device-to-Device Transfer
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Explicit user-initiated exchange of compact JSON packets without internet connectivity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/?autostart=1&device=AND-FIELD-${Math.floor(10 + Math.random() * 89)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open 2nd Phone Tab</span>
          </a>

          <button
            type="button"
            onClick={handleScan}
            disabled={scanning}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap"
          >
            <Radio className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{scanning ? 'Scanning…' : 'Scan Nearby Devices'}</span>
          </button>
        </div>
      </div>

      {/* Honest Platform Capability Note */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>
            <strong>Local Transport Status:</strong> {capabilities.note}
          </p>
          {capabilities.webBluetoothAvailable && (
            <button
              type="button"
              onClick={handleWebBleProbe}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Bluetooth className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Probe Physical BLE</span>
            </button>
          )}
        </div>
        {bleProbeStatus && <p className="mt-1.5 font-mono text-[11px]">{bleProbeStatus}</p>}
        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          Limitations: Short-range point-to-point small structured packets only; does not replace emergency radio or claim multi-kilometer mesh.
        </p>
      </div>

      {statusNotice && (
        <div
          role="status"
          className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs font-medium text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-200"
        >
          {statusNotice}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Select Report & Compact Payload Preview */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <label
            htmlFor="peer-report-select"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            1. Select Report to Transmit Nearby
          </label>
          <select
            id="peer-report-select"
            value={selectedReport?.report_id || ''}
            onChange={(e) => setSelectedReportId(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {reports.map((r) => (
              <option key={r.report_id} value={r.report_id}>
                [{r.severity}] {r.report_id} — {r.title}
              </option>
            ))}
          </select>

          {packetPreview && (
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Compact JSON Packet (schema v{packetPreview.schema_version})</span>
                <span className="font-mono tabular-nums">{packetBytes} bytes</span>
              </div>
              <pre className="mt-1.5 max-h-52 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {JSON.stringify(packetPreview, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Discovered Peers & Explicit Authorization */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white">
              2. Nearby Authorized Devices ({peers.length})
            </h3>
            <span className="font-mono text-[11px] text-slate-500">This Device: {session.deviceId}</span>
          </div>

          {peers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                No nearby RESQNET devices discovered yet
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Click &ldquo;Open 2nd Phone Tab&rdquo; above, then tap &ldquo;Scan Nearby Devices&rdquo; to verify real two-device pairing and packet ACK.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {peers.map((peer) => (
                <div key={peer.deviceId} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {peer.responderName}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      {peer.deviceId} · {peer.rssiEstimate} dBm ·{' '}
                      {peer.paired ? 'Authorized' : 'Unpaired'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {!peer.paired ? (
                      <button
                        type="button"
                        onClick={() => handlePair(peer.deviceId)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pair</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSend(peer.deviceId)}
                        disabled={!selectedReport}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Send Packet</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Receiver Validation / Malformed Packet Tester */}
          <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <summary className="cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
              Receiver Validation &amp; Duplicate Packet Check
            </summary>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Paste a compact JSON packet (or malformed payload) to test strict receiver schema validation and deduplication.
            </p>
            <textarea
              rows={3}
              value={rawTestJson}
              onChange={(e) => setRawTestJson(e.target.value)}
              placeholder='{"id":"R-TEST-99","type":"ROAD_BLOCKED","latitude":20.29,"longitude":85.82,"severity":"CRITICAL","observed_at":"2026-11-26T10:00:00Z","reporter_id":"RESP-2","origin_device_id":"EXT-1","schema_version":1}'
              className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50 p-2 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="button"
              onClick={handleTestIncomingPayload}
              className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white dark:bg-slate-100 dark:text-slate-900"
            >
              Validate &amp; Ingest Test Packet
            </button>
          </details>
        </div>
      </div>

      {/* Transfer & Acknowledgement Log */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white">
          Packet Transfer &amp; Acknowledgement Log
        </h3>
        {transferLogs.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            No direct device transfers recorded yet.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
            {transferLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                <div className="flex items-start gap-2">
                  {log.status === 'REJECTED' ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{log.detail}</p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {log.direction} · Peer {log.peer_device_id} · {log.report_id}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
