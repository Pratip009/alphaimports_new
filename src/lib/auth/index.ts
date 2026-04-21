// src/lib/auth/index.ts
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma/client";
import type { AuthUser, UserRole } from "@/types";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback-secret-change-in-production"
);
const COOKIE_NAME = "auth_token";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

// ── Token creation ─────────────────────────────────────────────────────────────
export async function createToken(user: AuthUser): Promise<string> {
  return new SignJWT({
    id: user.id,
    email: user.email,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);
}

// ── Token verification ─────────────────────────────────────────────────────────
export async function verifyToken(token: string): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as AuthUser;
  } catch {
    return null;
  }
}

// ── Get current user from cookie (Server Components & Server Actions) ──────────
export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

// ── Get current user from request (API routes & middleware) ───────────────────
export async function getUserFromRequest(
  req: NextRequest
): Promise<AuthUser | null> {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

// ── Set auth cookie ────────────────────────────────────────────────────────────
export function setAuthCookie(response: Response, token: string): void {
  response.headers.append(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}; Path=/`
  );
}

// ── Clear auth cookie ──────────────────────────────────────────────────────────
export function clearAuthCookie(response: Response): void {
  response.headers.append(
    "Set-Cookie",
    `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Path=/`
  );
}

// ── Role guards ────────────────────────────────────────────────────────────────
export function isAdmin(user: AuthUser | null): boolean {
  return user?.role === "ADMIN";
}

export function isManager(user: AuthUser | null): boolean {
  return user?.role === "ADMIN" || user?.role === "MANAGER";
}

// ── Require auth (throws if not authenticated) ─────────────────────────────────
export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireAuth();
  if (!isAdmin(user)) throw new Error("FORBIDDEN");
  return user;
}

export async function requireManager(): Promise<AuthUser> {
  const user = await requireAuth();
  if (!isManager(user)) throw new Error("FORBIDDEN");
  return user;
}
