import { createServerClient } from "@/lib/supabase/server";
import {
  EmergencyRequest,
  Hospital,
  PreparationTask,
  AuditLogEntry,
  RequestStatus,
  EmergencyCategoryType,
  TaskStatus,
  TaskRole,
} from "@/lib/supabase/types";

export async function getHospitals(): Promise<Hospital[]> {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("hospitals")
    .select(`
      *,
      hospital_availability (*)
    `)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data?.map(mapHospitalRow) || [];
}

export async function getHospitalById(hospitalId: string): Promise<Hospital | null> {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("hospitals")
    .select(`
      *,
      hospital_availability (*)
    `)
    .eq("hospital_id", hospitalId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data ? mapHospitalRow(data) : null;
}

export async function getEmergencyRequest(requestId: string): Promise<EmergencyRequest | null> {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("emergency_requests")
    .select(`
      *,
      hospitals (*),
      preparation_tasks (*)
    `)
    .eq("request_id", requestId)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data ? mapEmergencyRequestRow(data) : null;
}

export async function getEmergencyRequestByAccessToken(accessTokenHash: string): Promise<EmergencyRequest | null> {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("emergency_requests")
    .select(`
      *,
      hospitals (*),
      preparation_tasks (*)
    `)
    .eq("access_token_hash", accessTokenHash)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }

  return data ? mapEmergencyRequestRow(data) : null;
}

export async function createEmergencyRequest(input: {
  request_id: string;
  category: EmergencyCategoryType;
  custom_description: string | null;
  user_location: string;
  selected_hospital_id: string;
  access_token_hash: string;
  eta_minutes: string;
}): Promise<EmergencyRequest> {
  const supabase = createServerClient();

  const { data: request, error: requestError } = await supabase
    .from("emergency_requests")
    .insert({
      request_id: input.request_id,
      category: input.category,
      custom_description: input.custom_description,
      user_location: input.user_location,
      selected_hospital_id: input.selected_hospital_id,
      request_status: "CREATED",
      eta_minutes: input.eta_minutes,
      access_token_hash: input.access_token_hash,
    })
    .select()
    .single();

  if (requestError) throw requestError;

  const tasks = generatePreparationTasks(input.request_id, input.category);
  const { error: tasksError } = await supabase.from("preparation_tasks").insert(tasks);
  if (tasksError) throw tasksError;

  await logAudit(request.request_id, "REQUEST_CREATED", "patient", {
    category: input.category,
    hospital_id: input.selected_hospital_id,
  });

  const { data: hospital } = await supabase
    .from("hospitals")
    .select("*")
    .eq("hospital_id", input.selected_hospital_id)
    .single();

  await supabase
    .from("emergency_requests")
    .update({ request_status: "NOTIFIED", acknowledged_at: new Date().toISOString() })
    .eq("request_id", input.request_id);

  await logAudit(input.request_id, "HOSPITAL_NOTIFIED", "system", {
    hospital_id: input.selected_hospital_id,
  });

  return getEmergencyRequest(input.request_id) as Promise<EmergencyRequest>;
}

export async function updateRequestStatus(
  requestId: string,
  newStatus: RequestStatus,
  actor: string,
  reason?: string
): Promise<EmergencyRequest> {
  const supabase = createServerClient();

  const { data: current, error: fetchError } = await supabase
    .from("emergency_requests")
    .select("request_status")
    .eq("request_id", requestId)
    .single();

  if (fetchError) throw fetchError;

  const validTransitions: Record<RequestStatus, RequestStatus[]> = {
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

  const currentStatus = current.request_status as RequestStatus;
  if (!validTransitions[currentStatus]?.includes(newStatus)) {
    throw new Error(`Invalid state transition from ${currentStatus} to ${newStatus}`);
  }

  const updates: Record<string, unknown> = { request_status: newStatus };
  if (newStatus === "ARRIVED") updates.arrived_at = new Date().toISOString();
  if (newStatus === "COMPLETED") updates.closed_at = new Date().toISOString();
  if (newStatus === "ESCALATED") updates.escalated_at = new Date().toISOString();
  if (newStatus === "REJECTED") updates.rejection_reason = reason;

  const { error: updateError } = await supabase
    .from("emergency_requests")
    .update(updates)
    .eq("request_id", requestId);

  if (updateError) throw updateError;

  await logAudit(requestId, "STATE_TRANSITION", actor, {
    from: current.request_status,
    to: newStatus,
    reason,
  });

  return getEmergencyRequest(requestId) as Promise<EmergencyRequest>;
}

export async function claimTask(
  taskId: string,
  staffName: string,
  staffRole: TaskRole
): Promise<PreparationTask> {
  const supabase = createServerClient();

  const { data: task, error: fetchError } = await supabase
    .from("preparation_tasks")
    .select("*, emergency_requests(request_id)")
    .eq("task_id", taskId)
    .single();

  if (fetchError) throw fetchError;
  if (task.task_status === "Claimed") {
    throw new Error(`Task already claimed by ${task.claimed_by}`);
  }

  const { error: updateError } = await supabase
    .from("preparation_tasks")
    .update({
      task_status: "Claimed",
      claimed_by: staffName,
      claimed_at: new Date().toISOString(),
    })
    .eq("task_id", taskId);

  if (updateError) throw updateError;

  await logAudit(task.emergency_requests.request_id, "TASK_CLAIMED", staffName, {
    task_id: taskId,
    role: staffRole,
    description: task.task_description,
  });

  const { data: updatedTask, error: updatedError } = await supabase
    .from("preparation_tasks")
    .select("*")
    .eq("task_id", taskId)
    .single();

  if (updatedError) throw updatedError;

  return mapTaskRow(updatedTask);
}

export async function getHospitalAlerts(hospitalId: string): Promise<EmergencyRequest[]> {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("emergency_requests")
    .select(`
      *,
      hospitals (*),
      preparation_tasks (*)
    `)
    .eq("selected_hospital_id", hospitalId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data?.map(mapEmergencyRequestRow) || [];
}

export async function getActiveHospitalAlerts(hospitalId: string): Promise<EmergencyRequest[]> {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("emergency_requests")
    .select(`
      *,
      hospitals (*),
      preparation_tasks (*)
    `)
    .eq("selected_hospital_id", hospitalId)
    .in("request_status", ["CREATED", "NOTIFIED", "HOSPITAL_PREPARING", "READY_FOR_ARRIVAL", "ARRIVED", "ESCALATED"])
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data?.map(mapEmergencyRequestRow) || [];
}

export async function logAudit(
  requestId: string,
  action: string,
  actor: string,
  details: Record<string, unknown>
): Promise<void> {
  const supabase = createServerClient();
  const { error } = await supabase.from("request_audit_log").insert({
    request_id: requestId,
    action,
    actor,
    details,
  });
  if (error) console.error("Audit log error:", error);
}

export async function getAuditLog(requestId: string): Promise<AuditLogEntry[]> {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("request_audit_log")
    .select("*")
    .eq("request_id", requestId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data?.map(mapAuditRow) || [];
}

function generatePreparationTasks(
  requestId: string,
  category: EmergencyCategoryType
): Omit<PreparationTask, "task_id" | "created_at">[] {
  const taskTemplates: Record<EmergencyCategoryType, { description: string; role: TaskRole }[]> = {
    "Chest Pain": [
      { description: "Interventional Cardiology & Cath Lab Mobilization", role: "Specialist / Surgeon" },
      { description: "12-Lead ECG Machine & Defibrillator Standby at Bay 1", role: "ER Nurse" },
      { description: "Dual IV Access & Cardiac Enzymes (Troponin) Blood Kit", role: "Resident Doctor" },
      { description: "Emergency Ambulance Ramp & Direct Bed Transfer Clearance", role: "Triage Officer" },
    ],
    "Stroke Symptoms": [
      { description: "Code Stroke CT/MRI Imaging Suite Pre-Clearance", role: "Radiology / Tech" },
      { description: "Neurology Specialist & Thrombolysis Checklist Activation", role: "Specialist / Surgeon" },
      { description: "Continuous Vitals, GCS Assessment & Point-of-Care Glucose Kit", role: "Resident Doctor" },
      { description: "Stroke Resuscitation Bay 2 Preparation", role: "ER Nurse" },
    ],
    "Serious Bleeding": [
      { description: "Massive Transfusion Protocol (Blood Bank: 2 Units O-Neg Standby)", role: "Resident Doctor" },
      { description: "Trauma Resuscitation Bay & Surgical Suction Ready", role: "ER Nurse" },
      { description: "On-Call Trauma & Orthopaedic Surgeon Alert", role: "Specialist / Surgeon" },
      { description: "Rapid Tourniquet, Pressure Dressing & Warming Blankets Setup", role: "Triage Officer" },
    ],
    "Severe Breathing": [
      { description: "High-Flow Oxygen & BiPAP / Mechanical Ventilator Pre-Set", role: "Radiology / Tech" },
      { description: "Emergency Airway / Rapid Sequence Intubation (RSI) Cart Ready", role: "Resident Doctor" },
      { description: "Respiratory ICU Bed Reservation & Nebulization Setup", role: "ER Nurse" },
      { description: "Arterial Blood Gas (ABG) Analyzer Ready & Pulmonology Standby", role: "Specialist / Surgeon" },
    ],
    "Not Sure / Other Emergency": [
      { description: "General Emergency Physician Assignment & Triage Assessment", role: "Resident Doctor" },
      { description: "Point-of-Care Ultrasound (POCUS) & Diagnostic Cart Standby", role: "Radiology / Tech" },
      { description: "Acute Medical Assessment Bay Allocation & Vitals Monitor", role: "ER Nurse" },
      { description: "Rapid Symptom Evaluation & Triage Officer Standby", role: "Triage Officer" },
    ],
  };

  const templates = taskTemplates[category] || taskTemplates["Not Sure / Other Emergency"];

  return templates.map((t) => ({
    request_id: requestId,
    task_description: t.description,
    assigned_role: t.role,
    task_status: "Pending" as TaskStatus,
    claimed_by: null,
    claimed_at: null,
  }));
}

function mapHospitalRow(row: Record<string, unknown>): Hospital {
  const availArray = row.hospital_availability as Record<string, unknown>[] | undefined;
  const avail = availArray?.[0];
  return {
    hospital_id: row.hospital_id as string,
    code: row.code as string,
    hospital_name: row.hospital_name as string,
    short_name: row.short_name as string,
    address: row.address as string,
    district: row.district as string,
    landmark: row.landmark as string | null,
    latitude: row.latitude as number | null,
    longitude: row.longitude as number | null,
    emergency_phone: row.emergency_phone as string,
    level: row.level as Hospital["level"],
    status: row.status as Hospital["status"],
    status_reason: row.status_reason as string | null,
    last_updated: row.last_updated as string,
    created_at: row.created_at as string,
    availability: avail
      ? {
          emergency_beds_available: avail.emergency_beds_available as boolean,
          icu_beds_available: avail.icu_beds_available as boolean,
          ventilators_available: avail.ventilators_available as boolean,
          oxygen_support_available: avail.oxygen_support_available as boolean,
          blood_bank_available: avail.blood_bank_available as boolean,
          cardiac_cath_lab_available: avail.cardiac_cath_lab_available as boolean,
          stroke_ct_unit_available: avail.stroke_ct_unit_available as boolean,
          trauma_bay_available: avail.trauma_bay_available as boolean,
        }
      : undefined,
    supported_categories: row.supported_categories as EmergencyCategoryType[],
    distance_km: row.distance_km as number | undefined,
    eta_minutes: row.eta_minutes as string | undefined,
  };
}

function mapEmergencyRequestRow(row: Record<string, unknown>): EmergencyRequest {
  return {
    request_id: row.request_id as string,
    category: row.category as EmergencyCategoryType,
    custom_description: row.custom_description as string | null,
    user_location: row.user_location as string,
    selected_hospital_id: row.selected_hospital_id as string,
    request_status: row.request_status as RequestStatus,
    eta_minutes: row.eta_minutes as string | null,
    created_at: row.created_at as string,
    acknowledged_at: row.acknowledged_at as string | null,
    escalated_at: row.escalated_at as string | null,
    arrived_at: row.arrived_at as string | null,
    closed_at: row.closed_at as string | null,
    rejection_reason: row.rejection_reason as string | null,
    hospital: row.hospitals ? mapHospitalRow(row.hospitals as Record<string, unknown>) : undefined,
    preparation_tasks: (row.preparation_tasks as Record<string, unknown>[] | undefined)?.map(mapTaskRow) || [],
  };
}

function mapTaskRow(row: Record<string, unknown>): PreparationTask {
  return {
    task_id: row.task_id as string,
    request_id: row.request_id as string,
    task_description: row.task_description as string,
    assigned_role: row.assigned_role as TaskRole,
    task_status: row.task_status as TaskStatus,
    claimed_by: row.claimed_by as string | null,
    claimed_at: row.claimed_at as string | null,
    created_at: row.created_at as string,
  };
}

function mapAuditRow(row: Record<string, unknown>): AuditLogEntry {
  return {
    log_id: row.log_id as string,
    request_id: row.request_id as string,
    action: row.action as string,
    actor: row.actor as string,
    details: row.details as Record<string, unknown> | null,
    created_at: row.created_at as string,
  };
}
