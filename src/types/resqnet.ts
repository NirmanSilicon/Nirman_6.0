export type IncidentCategory =
  | 'ROAD_BLOCKED'
  | 'FLOODING'
  | 'FIRE_HAZARD'
  | 'BUILDING_DAMAGE'
  | 'MEDICAL_EMERGENCY'
  | 'RESOURCE_SHORTAGE'
  | 'SHELTER_STATUS'
  | 'HOSPITAL_STATUS'
  | 'ASSISTANCE_REQUEST';

export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type SyncStatus =
  | 'DRAFT'
  | 'LOCAL_ONLY'
  | 'PENDING'
  | 'SENDING'
  | 'NEARBY_SENT'
  | 'SYNCED'
  | 'RETRY_REQUIRED'
  | 'NEEDS_REVIEW'
  | 'FAILED';

export type VerificationStatus =
  | 'UNREVIEWED'
  | 'VERIFIED'
  | 'NEEDS_CLARIFICATION'
  | 'CONFLICTING'
  | 'REJECTED'
  | 'RESOLVED';

export type SourceType = 'FIELD_LOCAL' | 'INTERNET_SYNC' | 'BLE_DIRECT' | 'RELAY';

export type FacilityCategory =
  | 'HOSPITAL'
  | 'WAREHOUSE'
  | 'RELIEF_SHELTER'
  | 'POLICE_STATION'
  | 'FIRE_STATION'
  | 'CONTROL_CENTRE';

export type ResourceType =
  | 'FOOD_PACKETS'
  | 'DRINKING_WATER'
  | 'OXYGEN_CYLINDERS'
  | 'MEDICINES'
  | 'HOSPITAL_BEDS'
  | 'SHELTER_CAPACITY'
  | 'FUEL_GENERATORS';

export type AvailabilityStatus =
  | 'AVAILABLE'
  | 'LIMITED'
  | 'LOW'
  | 'EXHAUSTED'
  | 'UNAVAILABLE'
  | 'REQUEST_SUBMITTED'
  | 'UNKNOWN';

export type UserRole =
  | 'FIELD_RESPONDER'
  | 'FACILITY_OPERATOR'
  | 'CONTROL_OPERATOR'
  | 'ADMIN'
  | 'PUBLIC_VIEWER';

export interface UserSession {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  region: string;
  deviceId: string;
  token: string | null;
  provisionedAt: string;
  expiresAt: string;
}

export interface Facility {
  facility_id: string;
  name: string;
  category: FacilityCategory;
  latitude: number;
  longitude: number;
  region: string;
  address: string;
  public_approved: boolean;
  public_contact?: string;
  capacity?: number;
  last_updated_at: string;
}

export interface ResourcePayload {
  facility_id: string;
  facility_name: string;
  resource_type: ResourceType;
  available_quantity: number;
  required_quantity: number;
  unit: string;
  availability_status: AvailabilityStatus;
}

export interface AuditEvent {
  event_id: string;
  report_id: string;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole;
  action:
    | 'CREATED_LOCAL'
    | 'TRANSFERRED_NEARBY'
    | 'RECEIVED_NEARBY'
    | 'SYNCED_SERVER'
    | 'VERIFIED'
    | 'FLAGGED_CLARIFICATION'
    | 'MARKED_CONFLICTING'
    | 'REJECTED'
    | 'RESOLVED'
    | 'NOTE_ADDED';
  note: string;
  timestamp: string;
}

export interface ResqReport {
  report_id: string;
  incident_type: IncidentCategory;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  location_label: string;
  facility_id?: string;
  severity: SeverityLevel;
  sync_status: SyncStatus;
  verification_status: VerificationStatus;
  observed_at: string;
  created_at: string;
  received_at?: string;
  last_updated_at: string;
  reporter_id: string;
  reporter_name: string;
  reporter_role: UserRole;
  device_id: string;
  origin_device_id: string;
  source_type: SourceType;
  hop_count: number;
  ttl: number;
  version: number;
  schema_version: number;
  retry_count: number;
  last_error?: string;
  resource?: ResourcePayload;
  reviewer_note?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  audit_trail: AuditEvent[];
}

export interface CompactPeerPacket {
  id: string;
  type: IncidentCategory;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  location_label: string;
  facility_id?: string;
  severity: SeverityLevel;
  observed_at: string;
  reporter_id: string;
  reporter_name: string;
  reporter_role: UserRole;
  origin_device_id: string;
  sender_device_id: string;
  hop_count: number;
  ttl: number;
  version: number;
  schema_version: 1;
  resource?: ResourcePayload;
}

export interface PublicAlert {
  alert_id: string;
  title: string;
  message: string;
  severity: SeverityLevel;
  region: string;
  issued_at: string;
  expires_at: string;
  issued_by: string;
  category: 'EVACUATION' | 'SHELTER_OPEN' | 'ROAD_CLOSURE' | 'SAFETY_ADVISORY';
}

export interface SupplyRecommendation {
  facility: Facility;
  available_quantity: number;
  unit: string;
  availability_status: AvailabilityStatus;
  distance_km: number;
  freshness: 'FRESH' | 'AGING' | 'STALE';
  last_reported_at: string;
  route_warning: string | null;
  score: number;
  rationale: string;
}

export const INCIDENT_CATEGORY_META: Record<
  IncidentCategory,
  { label: string; shortLabel: string; code: string }
> = {
  ROAD_BLOCKED: { label: 'Road / Bridge Blocked', shortLabel: 'Road Blocked', code: 'RB' },
  FLOODING: { label: 'Flooding / Waterlogging', shortLabel: 'Flooding', code: 'FL' },
  FIRE_HAZARD: { label: 'Fire or Hazard', shortLabel: 'Fire Hazard', code: 'FH' },
  BUILDING_DAMAGE: { label: 'Building / Structure Damage', shortLabel: 'Structure', code: 'BD' },
  MEDICAL_EMERGENCY: { label: 'Medical Assistance Needed', shortLabel: 'Medical', code: 'ME' },
  RESOURCE_SHORTAGE: { label: 'Resource / Supply Shortage', shortLabel: 'Shortage', code: 'RS' },
  SHELTER_STATUS: { label: 'Shelter / Relief Status', shortLabel: 'Shelter', code: 'SH' },
  HOSPITAL_STATUS: { label: 'Hospital Status Update', shortLabel: 'Hospital', code: 'HS' },
  ASSISTANCE_REQUEST: { label: 'Personnel / Equipment Request', shortLabel: 'Assistance', code: 'AR' },
};

export const RESOURCE_META: Record<ResourceType, { label: string; defaultUnit: string }> = {
  FOOD_PACKETS: { label: 'Food Packets', defaultUnit: 'packets' },
  DRINKING_WATER: { label: 'Drinking Water', defaultUnit: 'litres' },
  OXYGEN_CYLINDERS: { label: 'Medical Oxygen Cylinders', defaultUnit: 'cylinders' },
  MEDICINES: { label: 'Essential Medicines', defaultUnit: 'kits' },
  HOSPITAL_BEDS: { label: 'Available Hospital Beds', defaultUnit: 'beds' },
  SHELTER_CAPACITY: { label: 'Shelter Bed Capacity', defaultUnit: 'slots' },
  FUEL_GENERATORS: { label: 'Generator Fuel', defaultUnit: 'litres' },
};
