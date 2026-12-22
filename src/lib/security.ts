import crypto from 'crypto';
import type { AdminRole } from './admin-auth';
import { getCurrentStaff } from './auth';

export const ADMIN_SESSION_TTL_SEC = 30 * 60; // 30 minutes idle timeout
export const MAX_JSON_BODY_BYTES = 16 * 1024; // 16 KB payload limit
export const BRUTE_FORCE_MAX_FAILS = 5;
export const BRUTE_FORCE_LOCK_MS = 15 * 60 * 1000; // 15 minutes

// Cookie config (never localStorage)
export function getSecureSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: ADMIN_SESSION_TTL_SEC,
  };
}

// Mask phone for Order Tracking & Moderator views: 01712345678 -> 017****5678
export function maskPhone(phone: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 7) return '****';
  return `${digits.slice(0, 3)}****${digits.slice(-4)}`;
}

// HTML & CRLF escaping (protects Telegram HTML parse_mode & logs)
export function escapeText(input: string): string {
  return String(input || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Enforce 16 KB JSON body limit
export function isBodyWithinLimit(req: Request, maxBytes = MAX_JSON_BODY_BYTES): boolean {
  const len = Number(req.headers.get('content-length') || 0);
  return len <= maxBytes;
}

// In-memory sliding-window Rate Limiter (single-instance / fallback)
const rateBuckets = new Map<string, number[]>();
export function checkRateLimit(key: string, maxRequests: number, windowMs: number): { ok: boolean; remaining: number } {
  const now = Date.now();
  const hits = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= maxRequests) {
    rateBuckets.set(key, hits);
    return { ok: false, remaining: 0 };
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  return { ok: true, remaining: maxRequests - hits.length };
}

// Distributed Upstash Redis REST adapter (auto-activates when env vars are set)
export async function checkRateLimitAsync(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<{ ok: boolean; remaining: number; backend: 'redis' | 'memory' }> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    return { ...checkRateLimit(key, maxRequests, windowMs), backend: 'memory' };
  }

  try {
    const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
    const bucketKey = `ns_rl:${key}`;
    const res = await fetch(`${redisUrl.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', bucketKey],
        ['EXPIRE', bucketKey, String(windowSec), 'NX'],
      ]),
    });
    if (!res.ok) {
      return { ...checkRateLimit(key, maxRequests, windowMs), backend: 'memory' };
    }
    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 1);
    const ok = count <= maxRequests;
    return { ok, remaining: Math.max(0, maxRequests - count), backend: 'redis' };
  } catch {
    return { ...checkRateLimit(key, maxRequests, windowMs), backend: 'memory' };
  }
}

// Brute-force lockout tracker (5 fails -> 15 min lock)
const failTracker = new Map<string, { count: number; lockedUntil: number }>();
export function recordLoginFailure(identifier: string): { locked: boolean; notifyTelegram: boolean } {
  const now = Date.now();
  const rec = failTracker.get(identifier) || { count: 0, lockedUntil: 0 };
  rec.count += 1;
  if (rec.count >= BRUTE_FORCE_MAX_FAILS) {
    rec.lockedUntil = now + BRUTE_FORCE_LOCK_MS;
    failTracker.set(identifier, rec);
    return { locked: true, notifyTelegram: true };
  }
  failTracker.set(identifier, rec);
  return { locked: false, notifyTelegram: false };
}

export function isLoginLocked(identifier: string): boolean {
  const rec = failTracker.get(identifier);
  if (!rec) return false;
  if (Date.now() > rec.lockedUntil) {
    failTracker.delete(identifier);
    return false;
  }
  return rec.lockedUntil > 0;
}

export function clearLoginFailures(identifier: string) {
  failTracker.delete(identifier);
}

// Server-side RBAC gate: always verifies signed httpOnly cmbd_session via getCurrentStaff()
export async function requireAdminApi(
  allowedRoles: AdminRole[]
): Promise<
  | { ok: true; role: AdminRole; staff: NonNullable<Awaited<ReturnType<typeof getCurrentStaff>>> }
  | { ok: false; status: 401 | 403; error: string }
> {
  const staff = await getCurrentStaff();
  if (!staff) {
    return { ok: false, status: 401, error: 'অনুমতি নেই। লগইন করা প্রয়োজন।' };
  }
  const role = staff.role as AdminRole;
  if (!allowedRoles.includes(role)) {
    return { ok: false, status: 403, error: `এই কাজের অনুমতি ${role}-এর নেই।` };
  }
  return { ok: true, role, staff };
}

// HMAC-SHA256 Webhook signature verification (constant-time compare)
export function verifyWebhookSignature(rawBody: string, receivedSig: string, secret: string): boolean {
  if (!secret || !receivedSig) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(receivedSig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Strict Server-Side Price Recalculation (never trust browser price/discount)
export function calculateServerOrderTotal(params: {
  items: Array<{ dbUnitPrice: number; qty: number }>;
  deliveryCharge: number;
  verifiedDiscount: number;
  advancePaid?: number;
}) {
  const subtotal = params.items.reduce(
    (sum, it) => sum + Math.max(0, it.dbUnitPrice) * Math.max(1, Math.floor(it.qty)),
    0
  );
  const grandTotal = Math.max(
    0,
    subtotal + Math.max(0, params.deliveryCharge) - Math.max(0, params.verifiedDiscount)
  );
  const advancePaid = Math.min(grandTotal, Math.max(0, params.advancePaid || 0));
  return { subtotal, grandTotal, advancePaid, codDue: grandTotal - advancePaid };
}
