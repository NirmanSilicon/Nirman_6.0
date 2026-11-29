export type EmergencyCategoryType =
  | "Chest Pain"
  | "Stroke Symptoms"
  | "Serious Bleeding"
  | "Severe Breathing"
  | "Not Sure / Other Emergency";

export type HospitalStatus = "accepting" | "limited" | "divert";

export type HospitalLevel =
  | "Level 1 Apex Emergency & Trauma"
  | "Tertiary Multi-Speciality Emergency"
  | "Major Emergency Centre";

export type RequestStatus =
  | "CREATED"
  | "NOTIFIED"
  | "HOSPITAL_PREPARING"
  | "READY_FOR_ARRIVAL"
  | "ARRIVED"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED"
  | "ESCALATED";

export type TaskStatus = "Pending" | "Claimed" | "Completed";

export type TaskRole =
  | "ER Nurse"
  | "Resident Doctor"
  | "Specialist / Surgeon"
  | "Radiology / Tech"
  | "Triage Officer";

export interface HospitalAvailability {
  emergency_beds_available: boolean;
  icu_beds_available: boolean;
  ventilators_available: boolean;
  oxygen_support_available: boolean;
  blood_bank_available: boolean;
  cardiac_cath_lab_available: boolean;
  stroke_ct_unit_available: boolean;
  trauma_bay_available: boolean;
}

export interface Hospital {
  hospital_id: string;
  code: string;
  hospital_name: string;
  short_name: string;
  address: string;
  district: string;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
  emergency_phone: string;
  level: HospitalLevel;
  status: HospitalStatus;
  status_reason: string | null;
  last_updated: string;
  created_at: string;
  availability?: HospitalAvailability;
  supported_categories: EmergencyCategoryType[];
  distance_km?: number;
  eta_minutes?: string;
}

export interface EmergencyRequest {
  request_id: string;
  category: EmergencyCategoryType;
  custom_description: string | null;
  user_location: string;
  selected_hospital_id: string;
  request_status: RequestStatus;
  eta_minutes: string | null;
  created_at: string;
  acknowledged_at: string | null;
  escalated_at: string | null;
  arrived_at: string | null;
  closed_at: string | null;
  rejection_reason: string | null;
  hospital?: Hospital;
  preparation_tasks?: PreparationTask[];
}

export interface PreparationTask {
  task_id: string;
  request_id: string;
  task_description: string;
  assigned_role: TaskRole;
  task_status: TaskStatus;
  claimed_by: string | null;
  claimed_at: string | null;
  created_at: string;
}

export interface AuditLogEntry {
  log_id: string;
  request_id: string;
  action: string;
  actor: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface CreateEmergencyRequestInput {
  category: EmergencyCategoryType;
  custom_description?: string;
  user_location: string;
  selected_hospital_id: string;
}

export interface EmergencyRequestResponse {
  request_id: string;
  category: EmergencyCategoryType;
  custom_description: string | null;
  user_location: string;
  hospital_name: string;
  hospital_phone: string;
  hospital_address: string;
  status: RequestStatus;
  status_text: string;
  eta_minutes: string;
  created_at: string;
  access_token: string;
}

export interface RequestStatusResponse {
  request_id: string;
  category: EmergencyCategoryType;
  custom_description: string | null;
  category_icon: string;
  patient_location: string;
  hospital_id: string;
  hospital_name: string;
  hospital_phone: string;
  hospital_address: string;
  status: RequestStatus;
  status_text: string;
  created_at: string;
  created_timestamp: number;
  eta_minutes: string;
  preparation_tasks: {
    id: string;
    title: string;
    role: TaskRole;
    status: TaskStatus;
    claimed_by?: string;
    claimed_at?: string;
    time: string;
  }[];
  preparation_updates: {
    title: string;
    status: "Completed" | "In Progress" | "Pending";
    time: string;
  }[];
  arrived_at?: string;
  closed_at?: string;
  rejection_reason?: string;
}

export interface HospitalAlertsResponse {
  alerts: EmergencyRequest[];
}

export interface ClaimTaskInput {
  task_id: string;
  staff_name: string;
  staff_role: TaskRole;
}

export interface ClaimTaskResponse {
  success: boolean;
  claimed_by?: string;
  claimed_at?: string;
  error?: string;
}

export interface StateTransitionInput {
  new_state: RequestStatus;
  actor: string;
  reason?: string;
}

export interface StateTransitionResponse {
  success: boolean;
  new_state?: RequestStatus;
  error?: string;
}

export interface RejectAlertInput {
  reason: string;
}

export interface ApiError {
  error: string;
  code: string;
  status: number;
  details?: Record<string, unknown>;
}

export const EMERGENCY_CATEGORIES: EmergencyCategoryType[] = [
  "Chest Pain",
  "Stroke Symptoms",
  "Serious Bleeding",
  "Severe Breathing",
  "Not Sure / Other Emergency",
];

export const CATEGORY_ICONS: Record<EmergencyCategoryType, string> = {
  "Chest Pain": "🫀",
  "Stroke Symptoms": "🧠",
  "Serious Bleeding": "🩸",
  "Severe Breathing": "🫁",
  "Not Sure / Other Emergency": "❓",
};

export const VALID_STATE_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  CREATED: ["NOTIFIED", "HOSPITAL_PREPARING", "CANCELLED"],
  NOTIFIED: ["HOSPITAL_PREPARING", "READY_FOR_ARRIVAL", "ARRIVED", "REJECTED", "CANCELLED", "ESCALATED"],
  HOSPITAL_PREPARING: ["READY_FOR_ARRIVAL", "ARRIVED", "REJECTED", "CANCELLED", "ESCALATED"],
  ESCALATED: ["READY_FOR_ARRIVAL", "ARRIVED", "REJECTED", "CANCELLED"],
  READY_FOR_ARRIVAL: ["ARRIVED", "COMPLETED", "CANCELLED"],
  ARRIVED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function isValidStateTransition(
  from: RequestStatus,
  to: RequestStatus
): boolean {
  return VALID_STATE_TRANSITIONS[from]?.includes(to) ?? false;
}

export function generateRequestId(category: EmergencyCategoryType): string {
  const prefix = category === "Not Sure / Other Emergency" ? "NS" : "EM";
  const uniqueCode = Math.floor(1000 + Math.random() * 9000);
  return `GH-2026-${prefix}${uniqueCode}`;
}

export function generateAccessToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  return crypto.subtle.digest("SHA-256", data).then((hash) => {
    return Array.from(new Uint8Array(hash), (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("");
  });
}

export async function verifyToken(token: string, hashedToken: string): Promise<boolean> {
  const hashedInput = await hashToken(token);
  return hashedInput === hashedToken;
}
