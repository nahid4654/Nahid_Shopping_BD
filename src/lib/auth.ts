import crypto from "crypto";
import { cookies } from "next/headers";

export type StaffRole = "Administrator" | "Admin" | "Moderator";

export const SESSION_COOKIE_NAME = "cmbd_session";
export const ADMIN_SESSION_TTL_SECONDS = 30 * 60; // 30 minutes (short TTL + refresh)
export const ORDER_AMEND_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes

export interface SessionPayload {
  userId: string;
  name: string;
  email: string;
  role: StaffRole;
  exp: number;
}

function getSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret || secret.trim().length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CRITICAL: NEXTAUTH_SECRET environment variable must be set (min 16 chars) in production.");
    }
    return "local-dev-only-ephemeral-secret-not-for-prod";
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  return derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf);
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signSession(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000,
  };
  const data = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySession(token: string): SessionPayload | null {
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return null;
    const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
    if (!safeEqual(sig, expected)) return null;
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function signOrderAmendToken(orderId: string): string {
  const payload = { orderId, exp: Date.now() + ORDER_AMEND_TOKEN_TTL_MS };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyOrderAmendToken(token: string, expectedOrderId: string): boolean {
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return false;
    const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
    if (!safeEqual(sig, expected)) return false;
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as { orderId: string; exp: number };
    return parsed.orderId === expectedOrderId && parsed.exp >= Date.now();
  } catch {
    return false;
  }
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  };
}

export async function getCurrentStaff(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySession(token) : null;
}

export const canAccessFinance = (role: StaffRole) => role === "Administrator" || role === "Admin";
export const canDeleteOrRefund = (role: StaffRole) => role === "Administrator";
export const canManageStaff = (role: StaffRole) => role === "Administrator";
