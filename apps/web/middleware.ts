import { authMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export default authMiddleware({
  // Routes that can be accessed while signed out
  publicRoutes: [
    "/",
    "/api/health/live",
    "/api/health/ready",
    "/api/auth/csrf",
    "/sign-in(.*)",
    "/sign-up(.*)",
  ],
  
  // Routes that require authentication
  ignoredRoutes: [
    "/api/health/live",
    "/api/health/ready",
    "/api/auth/csrf",
    "/_next(.*)",
    "/static(.*)",
    "/favicon.ico",
  ],
  
  // Optional: Custom sign-in URL
  signInUrl: "/sign-in",
  
  // Optional: Custom after sign-in URL
  afterSignInUrl: "/command",
  afterSignUpUrl: "/command",
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};