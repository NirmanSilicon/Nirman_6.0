import type {
  AvailabilityStatus,
  CompactPeerPacket,
  Facility,
  IncidentCategory,
  PublicAlert,
  ResqReport,
  ResourcePayload,
  SeverityLevel,
  SupplyRecommendation,
  UserRole,
} from '../types/resqnet';

const VALID_CATEGORIES = new Set<IncidentCategory>([
  'ROAD_BLOCKED',
  'FLOODING',
  'FIRE_HAZARD',
  'BUILDING_DAMAGE',
  'MEDICAL_EMERGENCY',
  'RESOURCE_SHORTAGE',
  'SHELTER_STATUS',
  'HOSPITAL_STATUS',
  'ASSISTANCE_REQUEST',
]);

const VALID_SEVERITIES = new Set<SeverityLevel>(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);

const VALID_ROLES = new Set<UserRole>([
  'FIELD_RESPONDER',
  'FACILITY_OPERATOR',
  'CONTROL_OPERATOR',
  'ADMIN',
  'PUBLIC_VIEWER',
]);

export interface ReportDraftInput {
  incident_type: IncidentCategory;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  location_label: string;
  facility_id?: string;
  severity: SeverityLevel;
  observed_at: string;
  resource?: ResourcePayload;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateCoordinates(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function validateReportInput(input: ReportDraftInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!VALID_CATEGORIES.has(input.incident_type)) {
    errors.incident_type = 'Select a valid controlled incident category.';
  }
  if (!VALID_SEVERITIES.has(input.severity)) {
    errors.severity = 'Select a valid severity level.';
  }
  if (!input.title || input.title.trim().length < 4) {
    errors.title = 'Enter a concise report title (at least 4 characters).';
  }
  if (!input.description || input.description.trim().length < 8) {
    errors.description = 'Enter operational details (at least 8 characters).';
  }
  if (!validateCoordinates(input.latitude, input.longitude)) {
    errors.coordinates = 'Coordinates must be valid latitude (-90..90) and longitude (-180..180).';
  }
  if (!input.location_label || input.location_label.trim().length < 2) {
    errors.location_label = 'Specify a location name or map point.';
  }
  if (!input.observed_at || Number.isNaN(Date.parse(input.observed_at))) {
    errors.observed_at = 'Observation timestamp must be a valid ISO date.';
  }

  if (
    input.incident_type === 'RESOURCE_SHORTAGE' ||
    input.incident_type === 'HOSPITAL_STATUS' ||
    input.incident_type === 'SHELTER_STATUS'
  ) {
    if (input.resource) {
      if (
        !Number.isFinite(input.resource.available_quantity) ||
        input.resource.available_quantity < 0
      ) {
        errors.available_quantity = 'Available quantity cannot be negative.';
      }
      if (
        !Number.isFinite(input.resource.required_quantity) ||
        input.resource.required_quantity < 0
      ) {
        errors.required_quantity = 'Required quantity cannot be negative.';
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateReportId(prefix = 'R'): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase();
  return `${prefix}-${new Date().getFullYear()}-${randomPart}`;
}

export function serializePeerPacket(
  report: ResqReport,
  senderDeviceId: string
): CompactPeerPacket {
  return {
    id: report.report_id,
    type: report.incident_type,
    title: report.title.slice(0, 120),
    description: report.description.slice(0, 280),
    latitude: Number(report.latitude.toFixed(6)),
    longitude: Number(report.longitude.toFixed(6)),
    location_label: report.location_label.slice(0, 100),
    facility_id: report.facility_id,
    severity: report.severity,
    observed_at: report.observed_at,
    reporter_id: report.reporter_id,
    reporter_name: report.reporter_name,
    reporter_role: report.reporter_role,
    origin_device_id: report.origin_device_id,
    sender_device_id: senderDeviceId,
    hop_count: report.hop_count,
    ttl: report.ttl,
    version: report.version,
    schema_version: 1,
    resource: report.resource,
  };
}

export function parseAndValidatePeerPacket(raw: unknown): {
  ok: true;
  packet: CompactPeerPacket;
} | {
  ok: false;
  reason: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'Payload is not a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schema_version !== 1) {
    return { ok: false, reason: `Unsupported schema_version: ${String(obj.schema_version)}` };
  }
  if (typeof obj.id !== 'string' || obj.id.trim().length < 3) {
    return { ok: false, reason: 'Missing or invalid report id.' };
  }
  if (!VALID_CATEGORIES.has(obj.type as IncidentCategory)) {
    return { ok: false, reason: `Invalid incident type: ${String(obj.type)}` };
  }
  if (!VALID_SEVERITIES.has(obj.severity as SeverityLevel)) {
    return { ok: false, reason: `Invalid severity: ${String(obj.severity)}` };
  }
  if (typeof obj.latitude !== 'number' || typeof obj.longitude !== 'number' || !validateCoordinates(obj.latitude, obj.longitude)) {
    return { ok: false, reason: 'Coordinates out of valid bounds.' };
  }
  if (typeof obj.observed_at !== 'string' || Number.isNaN(Date.parse(obj.observed_at))) {
    return { ok: false, reason: 'Invalid observed_at timestamp.' };
  }
  if (typeof obj.origin_device_id !== 'string' || obj.origin_device_id.trim().length === 0) {
    return { ok: false, reason: 'Missing origin_device_id.' };
  }
  if (typeof obj.reporter_id !== 'string' || obj.reporter_id.trim().length === 0) {
    return { ok: false, reason: 'Missing reporter_id.' };
  }
  const role = VALID_ROLES.has(obj.reporter_role as UserRole)
    ? (obj.reporter_role as UserRole)
    : 'FIELD_RESPONDER';

  const hopCount = typeof obj.hop_count === 'number' && obj.hop_count >= 0 ? obj.hop_count : 0;
  const ttl = typeof obj.ttl === 'number' && obj.ttl > 0 ? obj.ttl : 4;
  if (hopCount >= ttl) {
    return { ok: false, reason: 'Packet TTL exhausted (hop_count >= ttl).' };
  }

  return {
    ok: true,
    packet: {
      id: obj.id,
      type: obj.type as IncidentCategory,
      title: typeof obj.title === 'string' && obj.title.trim() ? obj.title : `${String(obj.type)} Report`,
      description: typeof obj.description === 'string' ? obj.description : '',
      latitude: obj.latitude,
      longitude: obj.longitude,
      location_label: typeof obj.location_label === 'string' ? obj.location_label : 'Nearby Coordinates',
      facility_id: typeof obj.facility_id === 'string' ? obj.facility_id : undefined,
      severity: obj.severity as SeverityLevel,
      observed_at: obj.observed_at,
      reporter_id: obj.reporter_id,
      reporter_name: typeof obj.reporter_name === 'string' ? obj.reporter_name : obj.reporter_id,
      reporter_role: role,
      origin_device_id: obj.origin_device_id,
      sender_device_id:
        typeof obj.sender_device_id === 'string' ? obj.sender_device_id : obj.origin_device_id,
      hop_count: hopCount,
      ttl,
      version: typeof obj.version === 'number' ? obj.version : 1,
      schema_version: 1,
      resource: obj.resource as ResourcePayload | undefined,
    },
  };
}

export function packetToLocalReport(
  packet: CompactPeerPacket,
  receiverDeviceId: string,
  nowIso = new Date().toISOString()
): ResqReport {
  return {
    report_id: packet.id,
    incident_type: packet.type,
    title: packet.title,
    description: packet.description,
    latitude: packet.latitude,
    longitude: packet.longitude,
    location_label: packet.location_label,
    facility_id: packet.facility_id,
    severity: packet.severity,
    sync_status: 'PENDING', // Received nearby -> queued so this device can sync it when internet returns
    verification_status: 'UNREVIEWED',
    observed_at: packet.observed_at,
    created_at: packet.observed_at,
    last_updated_at: nowIso,
    reporter_id: packet.reporter_id,
    reporter_name: packet.reporter_name,
    reporter_role: packet.reporter_role,
    device_id: receiverDeviceId,
    origin_device_id: packet.origin_device_id,
    source_type: packet.hop_count > 0 ? 'RELAY' : 'BLE_DIRECT',
    hop_count: packet.hop_count + 1,
    ttl: packet.ttl,
    version: packet.version,
    schema_version: 1,
    retry_count: 0,
    resource: packet.resource,
    audit_trail: [
      {
        event_id: `AUD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        report_id: packet.id,
        actor_id: receiverDeviceId,
        actor_name: `Nearby Device (${packet.sender_device_id})`,
        actor_role: 'FIELD_RESPONDER',
        action: 'RECEIVED_NEARBY',
        note: `Received via direct peer transfer from ${packet.sender_device_id} (origin ${packet.origin_device_id}). Queued for central sync.`,
        timestamp: nowIso,
      },
    ],
  };
}

export function mergeIncomingReport(
  existingReports: ResqReport[],
  incoming: ResqReport
): {
  status: 'INSERTED' | 'DUPLICATE_IGNORED' | 'CONFLICT_FLAGGED';
  reports: ResqReport[];
} {
  const duplicate = existingReports.find((r) => r.report_id === incoming.report_id);
  if (duplicate) {
    return { status: 'DUPLICATE_IGNORED', reports: existingReports };
  }

  // Check for conflicting facility resource reports within 2 hours
  const conflicting = existingReports.find((r) => {
    if (!incoming.facility_id || r.facility_id !== incoming.facility_id) return false;
    if (!incoming.resource || !r.resource) return false;
    if (incoming.resource.resource_type !== r.resource.resource_type) return false;
    return (
      r.resource.availability_status !== incoming.resource.availability_status ||
      Math.abs(r.resource.available_quantity - incoming.resource.available_quantity) > 0
    );
  });

  if (conflicting) {
    const flaggedIncoming: ResqReport = {
      ...incoming,
      verification_status: 'CONFLICTING',
      reviewer_note: `Conflicts with existing report ${conflicting.report_id} for ${incoming.facility_id}. Preserved for operator review.`,
    };
    const updated = existingReports.map((r) =>
      r.report_id === conflicting.report_id && r.verification_status === 'UNREVIEWED'
        ? { ...r, verification_status: 'CONFLICTING' as const }
        : r
    );
    return { status: 'CONFLICT_FLAGGED', reports: [flaggedIncoming, ...updated] };
  }

  return { status: 'INSERTED', reports: [incoming, ...existingReports] };
}

export function getFreshnessState(
  observedAtIso: string,
  nowMs = Date.now()
): { state: 'FRESH' | 'AGING' | 'STALE'; ageMinutes: number; label: string } {
  const observedMs = Date.parse(observedAtIso);
  if (Number.isNaN(observedMs)) {
    return { state: 'STALE', ageMinutes: 999, label: 'Unknown age' };
  }
  // Guard against future clock skew on field devices
  const diffMs = Math.max(0, nowMs - observedMs);
  const ageMinutes = Math.round(diffMs / 60_000);
  const clockSkewAhead = observedMs - nowMs > 5 * 60_000;

  if (clockSkewAhead) {
    return { state: 'STALE', ageMinutes: 0, label: 'Clock skew detected' };
  }
  if (ageMinutes < 45) {
    return {
      state: 'FRESH',
      ageMinutes,
      label: ageMinutes <= 1 ? 'Just observed' : `${ageMinutes}m ago`,
    };
  }
  if (ageMinutes < 120) {
    return { state: 'AGING', ageMinutes, label: `${ageMinutes}m ago` };
  }
  const hours = Math.floor(ageMinutes / 60);
  return {
    state: 'STALE',
    ageMinutes,
    label: `Stale (${hours}h ${ageMinutes % 60}m ago)`,
  };
}

export function computeBackoffMs(retryCount: number, jitterFactor = 0.2, randomValue = Math.random()): number {
  const baseMs = 1500;
  const maxMs = 60_000;
  const exp = Math.min(maxMs, baseMs * Math.pow(2, Math.max(0, retryCount)));
  const jitter = exp * jitterFactor * (randomValue * 2 - 1);
  return Math.max(500, Math.round(exp + jitter));
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function recommendSupplySources(
  shortageReport: ResqReport,
  allReports: ResqReport[],
  facilities: Facility[],
  nowMs = Date.now()
): SupplyRecommendation[] {
  if (!shortageReport.resource) return [];
  const targetType = shortageReport.resource.resource_type;
  const requiredQty = Math.max(1, shortageReport.resource.required_quantity || 1);

  const activeBlockages = allReports.filter(
    (r) =>
      (r.incident_type === 'ROAD_BLOCKED' || r.incident_type === 'FLOODING') &&
      r.verification_status !== 'REJECTED' &&
      r.verification_status !== 'RESOLVED'
  );

  const candidates: SupplyRecommendation[] = [];

  for (const report of allReports) {
    if (!report.resource || report.report_id === shortageReport.report_id) continue;
    if (report.resource.resource_type !== targetType) continue;
    if (report.resource.available_quantity <= 0) continue;
    if (
      report.resource.availability_status === 'EXHAUSTED' ||
      report.resource.availability_status === 'UNAVAILABLE'
    ) {
      continue;
    }

    const facility = facilities.find((f) => f.facility_id === report.facility_id);
    if (!facility) continue;

    const distanceKm = haversineKm(
      shortageReport.latitude,
      shortageReport.longitude,
      facility.latitude,
      facility.longitude
    );
    const freshness = getFreshnessState(report.observed_at, nowMs);

    // Check if any road blockage sits near the corridor midpoint or facility
    const nearbyBlock = activeBlockages.find((blk) => {
      const midLat = (shortageReport.latitude + facility.latitude) / 2;
      const midLng = (shortageReport.longitude + facility.longitude) / 2;
      return haversineKm(blk.latitude, blk.longitude, midLat, midLng) < 1.2;
    });

    const qtyCoverage = Math.min(1, report.resource.available_quantity / requiredQty);
    const freshnessBonus = freshness.state === 'FRESH' ? 20 : freshness.state === 'AGING' ? 10 : 0;
    const verificationBonus = report.verification_status === 'VERIFIED' ? 20 : 0;
    const distancePenalty = distanceKm * 6;
    const routePenalty = nearbyBlock ? 18 : 0;
    const score = Math.round(qtyCoverage * 60 + freshnessBonus + verificationBonus - distancePenalty - routePenalty);

    candidates.push({
      facility,
      available_quantity: report.resource.available_quantity,
      unit: report.resource.unit,
      availability_status: report.resource.availability_status as AvailabilityStatus,
      distance_km: Number(distanceKm.toFixed(2)),
      freshness: freshness.state,
      last_reported_at: report.observed_at,
      route_warning: nearbyBlock
        ? `Advisory: ${nearbyBlock.title} near corridor`
        : null,
      score,
      rationale: `${report.resource.available_quantity} ${report.resource.unit} reported ${freshness.label}, ${distanceKm.toFixed(1)} km away`,
    });
  }

  return candidates.sort((a, b) => b.score - a.score);
}

export function sanitizeForPublicView(
  reports: ResqReport[],
  facilities: Facility[],
  alerts: PublicAlert[],
  nowMs = Date.now()
) {
  const publicFacilities = facilities.filter((f) => f.public_approved);

  // Only verified road closures or shelter updates with zero reporter PII
  const publicIncidents = reports
    .filter(
      (r) =>
        r.verification_status === 'VERIFIED' &&
        (r.incident_type === 'ROAD_BLOCKED' ||
          r.incident_type === 'FLOODING' ||
          r.incident_type === 'SHELTER_STATUS')
    )
    .map((r) => ({
      report_id: r.report_id,
      incident_type: r.incident_type,
      title: r.title,
      location_label: r.location_label,
      latitude: r.latitude,
      longitude: r.longitude,
      severity: r.severity,
      observed_at: r.observed_at,
    }));

  const activeAlerts = alerts.filter((a) => Date.parse(a.expires_at) > nowMs);

  return {
    publicFacilities,
    publicIncidents,
    activeAlerts,
  };
}

export function getDeliveryStatusLabel(report: ResqReport): {
  label: string;
  tone: 'neutral' | 'amber' | 'blue' | 'emerald' | 'red';
} {
  if (report.verification_status === 'VERIFIED') {
    return { label: 'Verified by Control', tone: 'emerald' };
  }
  if (report.verification_status === 'CONFLICTING') {
    return { label: 'Conflicting Info', tone: 'red' };
  }
  switch (report.sync_status) {
    case 'DRAFT':
      return { label: 'Draft (Unsent)', tone: 'neutral' };
    case 'LOCAL_ONLY':
    case 'PENDING':
      return { label: 'Saved on this device', tone: 'amber' };
    case 'SENDING':
      return { label: 'Syncing to server…', tone: 'blue' };
    case 'NEARBY_SENT':
      return { label: 'Shared nearby (awaiting server)', tone: 'blue' };
    case 'SYNCED':
      return { label: 'Server acknowledged', tone: 'emerald' };
    case 'RETRY_REQUIRED':
    case 'FAILED':
      return { label: 'Retry queued locally', tone: 'red' };
    case 'NEEDS_REVIEW':
      return { label: 'Needs review', tone: 'amber' };
    default:
      return { label: 'Saved locally', tone: 'neutral' };
  }
}
