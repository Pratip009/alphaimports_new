// src/middleware.ts
// Runs on every request before page rendering.
// Handles: auth redirects, admin protection, CSRF header validation.

import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

const PUBLIC_PATHS = [
  "/auth/login",
  "/auth/register",
  "/store",
  "/api/search",
];

const ADMIN_PATHS = ["/admin"];
const MANAGER_PATHS = ["/admin"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ── Security headers on every response ──────────────────────────────────────
  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );

  // ── Admin route protection ───────────────────────────────────────────────────
  if (pathname.startsWith("/admin")) {
    const token = req.cookies.get("auth_token")?.value;

    if (!token) {
      return NextResponse.redirect(
        new URL(`/auth/login?redirect=${pathname}`, req.url)
      );
    }

    const user = await verifyToken(token);
    if (!user) {
      const res = NextResponse.redirect(
        new URL(`/auth/login?redirect=${pathname}`, req.url)
      );
      res.cookies.delete("auth_token");
      return res;
    }

    if (user.role !== "ADMIN" && user.role !== "MANAGER") {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  // ── Protected store routes (require login) ───────────────────────────────────
  if (
    pathname.startsWith("/store/checkout") ||
    pathname.startsWith("/store/account")
  ) {
    const token = req.cookies.get("auth_token")?.value;
    if (!token) {
      return NextResponse.redirect(
        new URL(`/auth/login?redirect=${pathname}`, req.url)
      );
    }
    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.redirect(
        new URL(`/auth/login?redirect=${pathname}`, req.url)
      );
    }
  }

  // ── CSRF protection for mutating API routes ──────────────────────────────────
  if (
    req.method !== "GET" &&
    req.method !== "HEAD" &&
    pathname.startsWith("/api/")
  ) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || `http://${host}`;

    if (origin && !origin.startsWith(appUrl)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.svg$).*)",
  ],
};
