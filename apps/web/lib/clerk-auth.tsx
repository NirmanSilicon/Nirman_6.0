"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { api, ApiError } from "@/lib/api";

interface ClerkSession {
  userId: string | null;
  sessionId: string | null;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    permissions: string[];
    organization: {
      id: string;
      name: string;
      slug: string;
    };
  } | null;
  loading: boolean;
  error: string | null;
  has: (permission: string) => boolean;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
}

const ClerkSessionContext = createContext<ClerkSession | null>(null);

export function ClerkSessionProvider({ children }: { children: React.ReactNode }) {
  const { userId, sessionId, isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const [error, setError] = useState<string | null>(null);

  // Sync with backend to get permissions and organization info
  const [session, setSession] = useState<ClerkSession | null>(null);

  const reload = async () => {
    if (!isSignedIn || !userId) {
      setSession({
        userId: null,
        sessionId: null,
        user: null,
        loading: false,
        error: null,
        has: () => false,
        signOut: async () => {},
        reload,
      });
      return;
    }

    try {
      const response = await api.get<{
        user: {
          id: string;
          email: string;
          full_name: string;
          role: string;
          permissions: string[];
          organization: {
            id: string;
            name: string;
            slug: string;
          };
        };
      }>("/api/v1/auth/me");
      
      const backendUser = response.data.user;
      
      setSession({
        userId,
        sessionId: sessionId || "",
        user: {
          id: backendUser.id,
          email: backendUser.email,
          fullName: backendUser.full_name,
          role: backendUser.role,
          permissions: backendUser.permissions,
          organization: backendUser.organization,
        },
        loading: false,
        error: null,
        has: (permission: string) => backendUser.permissions.includes(permission),
        signOut: async () => {
          await api.post("/api/v1/auth/logout");
          window.location.href = "/sign-in";
        },
        reload,
      });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to load session";
      setError(message);
      setSession({
        userId,
        sessionId: sessionId || "",
        user: null,
        loading: false,
        error: message,
        has: () => false,
        signOut: async () => {},
        reload,
      });
    }
  };

  useEffect(() => {
    if (isLoaded) {
      if (isSignedIn) {
        reload();
      } else {
        setSession({
          userId: null,
          sessionId: null,
          user: null,
          loading: false,
          error: null,
          has: () => false,
          signOut: async () => {},
          reload,
        });
      }
    }
  }, [isLoaded, isSignedIn, userId]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--command-bg)" }}>
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-10 h-10 border-4 border-sky-400/30 border-t-sky-400 rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading session…</p>
        </div>
      </div>
    );
  }

  return (
    <ClerkSessionContext.Provider value={session!}>
      {children}
    </ClerkSessionContext.Provider>
  );
}

export function useClerkSession(): ClerkSession {
  const context = useContext(ClerkSessionContext);
  if (!context) {
    throw new Error("useClerkSession must be used inside ClerkSessionProvider");
  }
  return context;
}

// Permission constants matching backend
export const PERMISSIONS = {
  // Auth
  AUTH_LOGIN: "auth:login",
  AUTH_REFRESH: "auth:refresh",
  AUTH_LOGOUT: "auth:logout",
  
  // Users
  USER_READ: "user:read",
  USER_MANAGE: "user:manage",
  
  // Registry
  REGISTRY_READ: "registry:read",
  REGISTRY_MANAGE: "registry:manage",
  
  // Cameras
  CAMERA_READ: "camera:read",
  CAMERA_MANAGE: "camera:manage",
  
  // Videos
  VIDEO_READ: "video:read",
  VIDEO_UPLOAD: "video:upload",
  VIDEO_PROCESS: "video:process",
  
  // Incidents
  INCIDENT_READ: "incident:read",
  INCIDENT_REVIEW: "incident:review",
  
  // Investigations
  INVESTIGATION_READ: "investigation:read",
  INVESTIGATION_ANALYZE: "investigation:analyze",
  INVESTIGATION_MANAGE: "investigation:manage",
  
  // Recommendations
  RECOMMENDATION_CREATE: "recommendation:create",
  RECOMMENDATION_APPROVE: "recommendation:approve",
  
  // Work orders
  WORK_ORDER_READ: "work_order:read",
  WORK_ORDER_CREATE: "work_order:create",
  WORK_ORDER_COMPLETE: "work_order:complete",
  WORK_ORDER_VERIFY: "work_order:verify",
  
  // Analytics
  ANALYTICS_READ: "analytics:read",
  HOTSPOT_ANALYZE: "hotspot:analyze",
  
  // Audit
  AUDIT_READ: "audit:read",
} as const;

export type Permission = keyof typeof PERMISSIONS;