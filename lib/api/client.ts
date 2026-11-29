// GoldenHour API Client — Frontend integration with backend

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api";

interface RequestInitWithAuth extends RequestInit {
  authToken?: string;
}

async function apiFetch<T>(endpoint: string, options: RequestInitWithAuth = {}): Promise<T> {
  const { authToken, headers, ...rest } = options;

  const requestHeaders: HeadersInit = {
    "Content-Type": "application/json",
    ...headers,
  };

  if (authToken) {
    (requestHeaders as Record<string, string>)["Authorization"] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...rest,
    headers: requestHeaders,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || `HTTP ${response.status}`) as Error & {
      code?: string;
      status?: number;
      details?: Record<string, unknown>;
    };
    error.code = data.code;
    error.status = response.status;
    error.details = data.details;
    throw error;
  }

  return data as T;
}

// Types matching backend API contract
export interface CreateEmergencyRequestInput {
  category: "Chest Pain" | "Stroke Symptoms" | "Serious Bleeding" | "Severe Breathing" | "Not Sure / Other Emergency";
  custom_description?: string;
  user_location: string;
  user_latitude?: number;
  user_longitude?: number;
  selected_hospital_id: string;
  chronic_conditions?: string[];
}

export interface CreateEmergencyRequestResponse {
  request_id: string;
  category: string;
  custom_description: string | null;
  user_location: string;
  hospital_name: string;
  hospital_phone: string;
  hospital_address: string;
  status: string;
  status_text: string;
  eta_minutes: string;
  created_at: string;
  access_token: string;
}

export interface RequestStatusResponse {
  request_id: string;
  category: string;
  custom_description: string | null;
  category_icon: string;
  patient_location: string;
  hospital_id: string;
  hospital_name: string;
  hospital_phone: string;
  hospital_address: string;
  status: string;
  status_text: string;
  created_at: string;
  created_timestamp: number;
  eta_minutes: string;
  preparation_tasks: Array<{
    id: string;
    title: string;
    role: string;
    status: "Pending" | "Claimed" | "Completed";
    claimed_by?: string;
    claimed_at?: string;
    time: string;
  }>;
  preparation_updates: Array<{
    title: string;
    status: "Completed" | "In Progress" | "Pending";
    time: string;
  }>;
  arrived_at?: string;
  closed_at?: string;
  rejection_reason?: string;
}

export interface HospitalDetailResponse {
  hospital: {
    id: string;
    name: string;
    short_name: string;
    address: string;
    district: string;
    landmark: string | null;
    latitude: number | null;
    longitude: number | null;
    emergency_phone: string;
    level: string;
    status: "accepting" | "limited" | "divert";
    status_reason: string | null;
    availability: {
      emergency_beds_available: boolean;
      icu_beds_available: boolean;
      ventilators_available: boolean;
      oxygen_support_available: boolean;
      blood_bank_available: boolean;
      cardiac_cath_lab_available: boolean;
      stroke_ct_unit_available: boolean;
      trauma_bay_available: boolean;
    } | null;
    supported_categories: string[];
    last_updated: string;
    distance_km: number | null;
    eta_minutes: string | null;
  };
  allocated_staff: {
    doctors: Array<{
      id: string;
      name: string;
      specialization: string;
      phone: string;
      status: "assigned" | "en_route" | "arrived";
    }>;
    nurses: Array<{
      id: string;
      name: string;
      role: string;
      phone: string;
      status: "assigned" | "en_route" | "arrived";
    }>;
    specialists: Array<{
      id: string;
      name: string;
      specialization: string;
      phone: string;
      status: "assigned" | "en_route" | "arrived";
    }>;
  };
  real_time_resources: {
    emergency_beds: { total: number; available: number; allocated: number };
    icu_beds: { total: number; available: number; allocated: number };
    ventilators: { total: number; available: number; allocated: number };
    oxygen_support: { total: number; available: number; allocated: number };
    blood_units: { total: number; available: number; allocated: number; types: string[] };
  };
}

export interface HospitalResponse {
  hospitals: Array<{
    id: string;
    name: string;
    short_name: string;
    address: string;
    district: string;
    landmark: string | null;
    distance_km: number | null;
    eta_minutes: string | null;
    emergency_phone: string;
    level: string;
    status: "accepting" | "limited" | "divert";
    status_reason: string | null;
    availability: {
      emergency_beds_available: boolean;
      icu_beds_available: boolean;
      ventilators_available: boolean;
      oxygen_support_available: boolean;
      blood_bank_available: boolean;
      cardiac_cath_lab_available: boolean;
      stroke_ct_unit_available: boolean;
      trauma_bay_available: boolean;
    } | null;
    supported_categories: string[];
    last_updated: string;
    match_score?: number;
    match_reasons?: string[];
  }>;
}

// API Functions
export const goldenHourApi = {
  // Emergency Requests
  createEmergencyRequest: (input: CreateEmergencyRequestInput) =>
    apiFetch<CreateEmergencyRequestResponse>("/emergency-requests", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  getRequestStatus: (requestId: string, accessToken?: string) =>
    apiFetch<RequestStatusResponse>(`/emergency-requests/${requestId}`, {
      authToken: accessToken,
    }),

  cancelRequest: (requestId: string, accessToken?: string) =>
    apiFetch<{ request_id: string; status: string; status_text: string; cancelled_at: string }>(
      `/emergency-requests/${requestId}/cancel`,
      {
        method: "POST",
        authToken: accessToken,
      }
    ),

  // Hospitals
  getHospitals: (params?: {
    category?: string;
    latitude?: number;
    longitude?: number;
    radius_km?: number;
    status?: "accepting" | "limited" | "divert";
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set("category", params.category);
    if (params?.latitude) searchParams.set("latitude", params.latitude.toString());
    if (params?.longitude) searchParams.set("longitude", params.longitude.toString());
    if (params?.radius_km) searchParams.set("radius_km", params.radius_km.toString());
    if (params?.status) searchParams.set("status", params.status);

    return apiFetch<HospitalResponse>(`/hospitals?${searchParams.toString()}`);
  },

  getHospitalDetail: (hospitalId: string, accessToken?: string) =>
    apiFetch<HospitalDetailResponse>(`/hospitals/${hospitalId}/detail`, {
      authToken: accessToken,
    }),

  // Health check
  healthCheck: () =>
    apiFetch<{ status: string; database: string; timestamp: string }>("/health"),
};

// Helper to get access token from URL or storage
export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;

  // Check URL first
  const urlParams = new URLSearchParams(window.location.search);
  const tokenFromUrl = urlParams.get("token");
  if (tokenFromUrl) return tokenFromUrl;

  // Check localStorage
  return localStorage.getItem("goldenhour_access_token");
}

export function setAccessToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("goldenhour_access_token", token);
  }
}

export function clearAccessToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("goldenhour_access_token");
  }
}
