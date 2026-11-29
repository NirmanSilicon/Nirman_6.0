import { z } from "zod";
import { EMERGENCY_CATEGORIES, type EmergencyCategoryType, type RequestStatus, type TaskRole } from "@/lib/supabase/types";

export const createEmergencyRequestSchema = z.object({
  category: z.enum(EMERGENCY_CATEGORIES as [EmergencyCategoryType, ...EmergencyCategoryType[]]),
  custom_description: z.string().max(1000).optional(),
  user_location: z.string().min(1).max(200),
  selected_hospital_id: z.string().uuid(),
});

export const claimTaskSchema = z.object({
  task_id: z.string().uuid(),
  staff_name: z.string().min(1).max(100),
  staff_role: z.enum([
    "ER Nurse",
    "Resident Doctor",
    "Specialist / Surgeon",
    "Radiology / Tech",
    "Triage Officer",
  ] as [TaskRole, ...TaskRole[]]),
});

export const stateTransitionSchema = z.object({
  new_state: z.enum([
    "CREATED",
    "NOTIFIED",
    "HOSPITAL_PREPARING",
    "READY_FOR_ARRIVAL",
    "ARRIVED",
    "COMPLETED",
    "REJECTED",
    "CANCELLED",
    "ESCALATED",
  ] as [RequestStatus, ...RequestStatus[]]),
  actor: z.string().min(1).max(100),
  reason: z.string().max(500).optional(),
});

export const rejectAlertSchema = z.object({
  reason: z.string().min(1).max(500),
});

export const hospitalQuerySchema = z.object({
  category: z.enum(EMERGENCY_CATEGORIES as [EmergencyCategoryType, ...EmergencyCategoryType[]]).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radius_km: z.coerce.number().min(1).max(100).default(20),
  status: z.enum(["accepting", "limited", "divert"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateEmergencyRequestInput = z.infer<typeof createEmergencyRequestSchema>;
export type ClaimTaskInput = z.infer<typeof claimTaskSchema>;
export type StateTransitionInput = z.infer<typeof stateTransitionSchema>;
export type RejectAlertInput = z.infer<typeof rejectAlertSchema>;
export type HospitalQueryInput = z.infer<typeof hospitalQuerySchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;

export function validateRequest<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const errors = result.error.flatten().fieldErrors;
    throw new Error(`Validation failed: ${JSON.stringify(errors)}`);
  }
  return result.data;
}
