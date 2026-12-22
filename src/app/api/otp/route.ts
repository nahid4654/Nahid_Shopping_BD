import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { checkRateLimitAsync } from "@/lib/security";
import { sendBanglaSms } from "@/lib/integrations";

const PhoneSchema = z.object({
  phone: z.string().trim().regex(/^01[3-9]\d{8}$/, "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন"),
});

const VerifySchema = PhoneSchema.extend({
  code: z.string().trim().regex(/^\d{6}$/, "৬ ডিজিটের OTP কোড দিন"),
});

function getOtpSecret(): string {
  const secret = process.env.OTP_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("OTP_SECRET or NEXTAUTH_SECRET must be set in production");
    }
    return "local-dev-otp-only-secret";
  }
  return secret;
}

function hashOtp(phone: string, code: string): string {
  return crypto.createHmac("sha256", getOtpSecret()).update(`${phone}:${code}`).digest("hex");
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = await checkRateLimitAsync(`otp:${ip}`, 5, 10 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: "অনেকবার OTP চেষ্টা করা হয়েছে। কিছুক্ষণ পরে চেষ্টা করুন।" }, { status: 429 });
  }

  const parsed = PhoneSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid phone" }, { status: 400 });
  }
  const { phone } = parsed.data;

  // 60s resend cooldown
  const recent = await prisma.otpChallenge.findFirst({
    where: { phone, createdAt: { gte: new Date(Date.now() - 60000) } },
  });
  if (recent) return NextResponse.json({ error: "Please wait 60 seconds before resending OTP" }, { status: 429 });

  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashOtp(phone, code);
  await prisma.otpChallenge.create({
    data: { phone, codeHash, expiresAt: new Date(Date.now() + 5 * 60000) },
  });

  await sendBanglaSms(phone, `আপনার Nahid Shopping Bd ভেরিফিকেশন কোড: ${code} (মেয়াদ ৫ মিনিট)`);
  return NextResponse.json({ ok: true, expiresInSec: 300 });
}

export async function PUT(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = await checkRateLimitAsync(`otp-verify:${ip}`, 10, 10 * 60 * 1000);
  if (!rl.ok) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });

  const parsed = VerifySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid OTP payload" }, { status: 400 });
  const { phone, code } = parsed.data;

  const row = await prisma.otpChallenge.findFirst({
    where: { phone, verifiedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!row || row.expiresAt < new Date()) return NextResponse.json({ error: "OTP expired" }, { status: 400 });
  if (row.attempts >= 3) return NextResponse.json({ error: "Max attempts exceeded" }, { status: 429 });

  const expectedBuf = Buffer.from(row.codeHash, "utf8");
  const givenBuf = Buffer.from(hashOtp(phone, code), "utf8");
  const valid = expectedBuf.length === givenBuf.length && crypto.timingSafeEqual(expectedBuf, givenBuf);

  if (!valid) {
    await prisma.otpChallenge.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
    return NextResponse.json({ error: "Invalid OTP" }, { status: 400 });
  }
  await prisma.otpChallenge.update({ where: { id: row.id }, data: { verifiedAt: new Date() } });
  return NextResponse.json({ ok: true, verified: true });
}
