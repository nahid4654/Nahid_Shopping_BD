import crypto from "crypto";
import { cookies } from "next/headers";

export const CUSTOMER_COOKIE_NAME = "ns_customer_session";
export const CUSTOMER_SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export type CustomerSessionPayload = {
  uid: string;
  name: string;
  email?: string;
  phone?: string;
  provider: "google" | "phone";
  picture?: string;
  exp: number;
};

export function normalizeBdPhone(raw: string): string | null {
  const cleaned = String(raw || "").replace(/[\s\-()]/g, "");
  if (/^01[3-9]\d{8}$/.test(cleaned)) return cleaned;
  if (/^\+?8801[3-9]\d{8}$/.test(cleaned)) {
    return cleaned.replace(/^\+?88/, "");
  }
  return null;
}

function getCustomerSecret(): string {
  const secret = process.env.CUSTOMER_SESSION_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("NEXTAUTH_SECRET or CUSTOMER_SESSION_SECRET must be set in production");
    }
    return "local-dev-customer-session-key-only";
  }
  return secret;
}

export function signCustomerSession(payload: Omit<CustomerSessionPayload, "exp">): string {
  const full: CustomerSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + CUSTOMER_SESSION_TTL_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto.createHmac("sha256", getCustomerSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyCustomerSession(token: string | undefined): CustomerSessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac("sha256", getCustomerSecret()).update(body).digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as CustomerSessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (!parsed.email && !parsed.phone) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getCustomerCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: CUSTOMER_SESSION_TTL_SECONDS,
  };
}

export async function getCurrentCustomer(): Promise<CustomerSessionPayload | null> {
  const store = await cookies();
  return verifyCustomerSession(store.get(CUSTOMER_COOKIE_NAME)?.value);
}
