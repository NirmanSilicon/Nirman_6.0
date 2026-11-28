import { localDb } from '../db/localDb';
import type { CompactPeerPacket, ResqReport, UserRole } from '../types/resqnet';
import {
  mergeIncomingReport,
  packetToLocalReport,
  parseAndValidatePeerPacket,
  serializePeerPacket,
} from '../utils/reportLogic';

const CHANNEL_NAME = 'resqnet_nearby_ble_v1';

export interface DiscoveredPeer {
  deviceId: string;
  responderName: string;
  role: UserRole;
  rssiEstimate: number;
  lastSeenAt: string;
  paired: boolean;
  transport: 'BROADCAST_LOCAL_LINK' | 'WEB_BLUETOOTH';
}

type ChannelMessage =
  | { kind: 'BEACON'; deviceId: string; responderName: string; role: UserRole; sentAt: string }
  | { kind: 'PAIR_REQUEST'; fromDeviceId: string; targetDeviceId: string; responderName: string }
  | { kind: 'PAIR_ACCEPT'; fromDeviceId: string; targetDeviceId: string }
  | {
      kind: 'REPORT_PACKET';
      fromDeviceId: string;
      targetDeviceId: string;
      packet: CompactPeerPacket;
      bytes: number;
    }
  | {
      kind: 'PACKET_ACK';
      fromDeviceId: string;
      targetDeviceId: string;
      reportId: string;
      status: 'ACCEPTED' | 'DUPLICATE' | 'REJECTED';
      reason?: string;
    };

export interface PeerCapabilities {
  webBluetoothAvailable: boolean;
  localPeerLinkAvailable: boolean;
  note: string;
}

export function inspectPeerCapabilities(): PeerCapabilities {
  const hasWebBle =
    typeof navigator !== 'undefined' &&
    'bluetooth' in navigator &&
    typeof (navigator as unknown as { bluetooth?: { requestDevice?: unknown } }).bluetooth
      ?.requestDevice === 'function';
  const hasBroadcast = typeof BroadcastChannel !== 'undefined';

  return {
    webBluetoothAvailable: hasWebBle,
    localPeerLinkAvailable: hasBroadcast,
    note: hasWebBle
      ? 'Web Bluetooth scanner API detected (requires HTTPS + physical GATT peripheral) alongside local multi-tab peer link.'
      : 'Browser does not expose BLE GATT server APIs; using local multi-session BroadcastChannel link for verifiable two-device packet exchange testing.',
  };
}

export class NearbyPeerManager {
  private channel: BroadcastChannel | null = null;
  private deviceId: string;
  private responderName: string;
  private role: UserRole;
  private peers = new Map<string, DiscoveredPeer>();
  private onPeersChange?: (peers: DiscoveredPeer[]) => void;
  private onIncomingReport?: (report: ResqReport, fromDeviceId: string, status: string) => void;
  private onAckReceived?: (reportId: string, fromDeviceId: string, status: string, reason?: string) => void;

  constructor(options: {
    deviceId: string;
    responderName: string;
    role: UserRole;
    onPeersChange?: (peers: DiscoveredPeer[]) => void;
    onIncomingReport?: (report: ResqReport, fromDeviceId: string, status: string) => void;
    onAckReceived?: (reportId: string, fromDeviceId: string, status: string, reason?: string) => void;
  }) {
    this.deviceId = options.deviceId;
    this.responderName = options.responderName;
    this.role = options.role;
    this.onPeersChange = options.onPeersChange;
    this.onIncomingReport = options.onIncomingReport;
    this.onAckReceived = options.onAckReceived;
  }

  start() {
    if (typeof BroadcastChannel === 'undefined') return;
    if (this.channel) return;
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.channel.onmessage = async (event: MessageEvent<ChannelMessage>) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.kind === 'BEACON' && msg.deviceId !== this.deviceId) {
        const existing = this.peers.get(msg.deviceId);
        this.peers.set(msg.deviceId, {
          deviceId: msg.deviceId,
          responderName: msg.responderName,
          role: msg.role,
          rssiEstimate: -54 - (msg.deviceId.charCodeAt(0) % 18),
          lastSeenAt: msg.sentAt,
          paired: existing?.paired ?? false,
          transport: 'BROADCAST_LOCAL_LINK',
        });
        this.emitPeers();
      } else if (msg.kind === 'PAIR_REQUEST' && msg.targetDeviceId === this.deviceId) {
        const existing = this.peers.get(msg.fromDeviceId);
        if (existing) {
          this.peers.set(msg.fromDeviceId, { ...existing, paired: true });
          this.emitPeers();
        }
        this.channel?.postMessage({
          kind: 'PAIR_ACCEPT',
          fromDeviceId: this.deviceId,
          targetDeviceId: msg.fromDeviceId,
        } satisfies ChannelMessage);
      } else if (msg.kind === 'PAIR_ACCEPT' && msg.targetDeviceId === this.deviceId) {
        const existing = this.peers.get(msg.fromDeviceId);
        if (existing) {
          this.peers.set(msg.fromDeviceId, { ...existing, paired: true });
          this.emitPeers();
        }
      } else if (msg.kind === 'REPORT_PACKET' && msg.targetDeviceId === this.deviceId) {
        await this.handleIncomingPacket(msg.fromDeviceId, msg.packet, msg.bytes);
      } else if (msg.kind === 'PACKET_ACK' && msg.targetDeviceId === this.deviceId) {
        await localDb.addTransferLog({
          id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          direction: 'OUTGOING',
          peer_device_id: msg.fromDeviceId,
          report_id: msg.reportId,
          status: msg.status === 'REJECTED' ? 'REJECTED' : 'ACKED',
          bytes: 0,
          timestamp: new Date().toISOString(),
          detail:
            msg.status === 'DUPLICATE'
              ? `Receiver ${msg.fromDeviceId} already had ${msg.reportId} (deduplicated).`
              : msg.status === 'ACCEPTED'
                ? `Receiver ${msg.fromDeviceId} validated and saved to local DB.`
                : `Rejected: ${msg.reason || 'Validation failed'}`,
        });
        this.onAckReceived?.(msg.reportId, msg.fromDeviceId, msg.status, msg.reason);
      }
    };
  }

  stop() {
    this.channel?.close();
    this.channel = null;
  }

  scanForPeers() {
    this.channel?.postMessage({
      kind: 'BEACON',
      deviceId: this.deviceId,
      responderName: this.responderName,
      role: this.role,
      sentAt: new Date().toISOString(),
    } satisfies ChannelMessage);
  }

  requestPair(targetDeviceId: string) {
    this.channel?.postMessage({
      kind: 'PAIR_REQUEST',
      fromDeviceId: this.deviceId,
      targetDeviceId,
      responderName: this.responderName,
    } satisfies ChannelMessage);
    const existing = this.peers.get(targetDeviceId);
    if (existing) {
      this.peers.set(targetDeviceId, { ...existing, paired: true });
      this.emitPeers();
    }
  }

  async sendReportToPeer(targetDeviceId: string, report: ResqReport): Promise<{
    packet: CompactPeerPacket;
    bytes: number;
  }> {
    const packet = serializePeerPacket(report, this.deviceId);
    const serialized = JSON.stringify(packet);
    const bytes = new Blob([serialized]).size;

    // Update local report status to NEARBY_SENT if still pending/local
    if (report.sync_status === 'PENDING' || report.sync_status === 'LOCAL_ONLY') {
      const updated: ResqReport = {
        ...report,
        sync_status: 'NEARBY_SENT',
        audit_trail: [
          ...report.audit_trail,
          {
            event_id: `AUD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
            report_id: report.report_id,
            actor_id: this.deviceId,
            actor_name: this.responderName,
            actor_role: this.role,
            action: 'TRANSFERRED_NEARBY',
            note: `Transmitted ${bytes}B compact packet to nearby peer ${targetDeviceId}.`,
            timestamp: new Date().toISOString(),
          },
        ],
      };
      await localDb.saveReportWithOutbox(updated, true);
    }

    this.channel?.postMessage({
      kind: 'REPORT_PACKET',
      fromDeviceId: this.deviceId,
      targetDeviceId,
      packet,
      bytes,
    } satisfies ChannelMessage);

    return { packet, bytes };
  }

  async simulateIncomingRawPayload(rawJsonText: string, senderDeviceId: string) {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawJsonText);
    } catch {
      await localDb.addTransferLog({
        id: `TX-${Date.now()}`,
        direction: 'INCOMING',
        peer_device_id: senderDeviceId,
        report_id: 'MALFORMED',
        status: 'REJECTED',
        bytes: rawJsonText.length,
        timestamp: new Date().toISOString(),
        detail: 'Rejected malformed JSON payload before persistence.',
      });
      return { ok: false, reason: 'Malformed JSON payload.' };
    }
    const result = await this.handleIncomingPacket(senderDeviceId, parsedJson, rawJsonText.length);
    return result;
  }

  private async handleIncomingPacket(senderDeviceId: string, rawPayload: unknown, bytes: number) {
    const validated = parseAndValidatePeerPacket(rawPayload);
    if (!validated.ok) {
      this.channel?.postMessage({
        kind: 'PACKET_ACK',
        fromDeviceId: this.deviceId,
        targetDeviceId: senderDeviceId,
        reportId: 'INVALID',
        status: 'REJECTED',
        reason: validated.reason,
      } satisfies ChannelMessage);
      await localDb.addTransferLog({
        id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        direction: 'INCOMING',
        peer_device_id: senderDeviceId,
        report_id: 'INVALID',
        status: 'REJECTED',
        bytes,
        timestamp: new Date().toISOString(),
        detail: `Rejected incoming packet: ${validated.reason}`,
      });
      return { ok: false, reason: validated.reason };
    }

    const incomingReport = packetToLocalReport(validated.packet, this.deviceId);
    const existing = await localDb.getAllReports();
    const merged = mergeIncomingReport(existing, incomingReport);

    if (merged.status === 'DUPLICATE_IGNORED') {
      this.channel?.postMessage({
        kind: 'PACKET_ACK',
        fromDeviceId: this.deviceId,
        targetDeviceId: senderDeviceId,
        reportId: validated.packet.id,
        status: 'DUPLICATE',
      } satisfies ChannelMessage);
      await localDb.addTransferLog({
        id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        direction: 'INCOMING',
        peer_device_id: senderDeviceId,
        report_id: validated.packet.id,
        status: 'DUPLICATE',
        bytes,
        timestamp: new Date().toISOString(),
        detail: `Duplicate report ${validated.packet.id} ignored cleanly.`,
      });
      return { ok: true, status: 'DUPLICATE' as const, report: incomingReport };
    }

    await localDb.saveReportWithOutbox(merged.reports[0], true);
    this.channel?.postMessage({
      kind: 'PACKET_ACK',
      fromDeviceId: this.deviceId,
      targetDeviceId: senderDeviceId,
      reportId: validated.packet.id,
      status: 'ACCEPTED',
    } satisfies ChannelMessage);

    await localDb.addTransferLog({
      id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      direction: 'INCOMING',
      peer_device_id: senderDeviceId,
      report_id: validated.packet.id,
      status: 'ACKED',
      bytes,
      timestamp: new Date().toISOString(),
      detail: `Validated and stored ${validated.packet.id} (${bytes}B) from ${senderDeviceId}.`,
    });

    this.onIncomingReport?.(merged.reports[0], senderDeviceId, merged.status);
    return { ok: true, status: merged.status, report: merged.reports[0] };
  }

  private emitPeers() {
    this.onPeersChange?.(Array.from(this.peers.values()));
  }
}
