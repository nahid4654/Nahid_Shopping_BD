import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  signSession,
  verifyPassword,
} from "@/lib/auth";
import {
  checkRateLimitAsync,
  clearLoginFailures,
  isLoginLocked,
  recordLoginFailure,
} from "@/lib/security";

function safeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = await checkRateLimitAsync(`login:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "একাধিকবার চেষ্টা করা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।" },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!email || !password) {
    return NextResponse.json({ error: "Email ও password দিন" }, { status: 400 });
  }

  const lockKey = `${ip}:${email}`;
  if (isLoginLocked(lockKey)) {
    return NextResponse.json(
      { error: "টানা ৫ বার ভুল লগইনের কারণে ১৫ মিনিটের জন্য লক করা হয়েছে।" },
      { status: 429 }
    );
  }

  // Owner email + password check from Vercel Environment Variables (no Firebase needed)
  const ownerEmail = (process.env.OWNER_ADMIN_EMAIL || "").trim().toLowerCase();
  const ownerPass = process.env.ADMIN_LOGIN_PASSWORD || "";
  if (ownerEmail && ownerPass && email === ownerEmail && safeMatch(password, ownerPass)) {
    clearLoginFailures(lockKey);
    const token = signSession({
      userId: "owner_admin_01",
      name: "Nahid",
      email: ownerEmail,
      role: "Administrator",
    });
    const res = NextResponse.json({
      user: { id: "owner_admin_01", name: "Nahid", email: ownerEmail, role: "Administrator" },
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return res;
  }

  const user = await prisma.staffUser.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    const fail = recordLoginFailure(lockKey);
    return NextResponse.json(
      {
        error: fail.locked
          ? "টানা ৫ বার ভুল লগইনের কারণে ১৫ মিনিটের জন্য লক করা হয়েছে।"
          : "ইমেইল বা পাসওয়ার্ড মেলেনি",
      },
      { status: fail.locked ? 429 : 401 }
    );
  }
  if (user.suspended) {
    return NextResponse.json({ error: "আপনার অ্যাকাউন্টটি সাসপেন্ড করা আছে" }, { status: 403 });
  }

  clearLoginFailures(lockKey);
  const token = signSession({
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });

  const res = NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
  return res;
}
