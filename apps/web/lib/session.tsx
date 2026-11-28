"use client";

import { ClerkSessionProvider, useClerkSession, ClerkSession } from "@/lib/clerk-auth";
import { SessionProvider as BaseSessionProvider } from "@/lib/session-base";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  return (
    <ClerkSessionProvider>
      <BaseSessionProvider>
        {children}
      </BaseSessionProvider>
    </ClerkSessionProvider>
  );
}

export function useSession(): ClerkSession {
  return useClerkSession();
}
