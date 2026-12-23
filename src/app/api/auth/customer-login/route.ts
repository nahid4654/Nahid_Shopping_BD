import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyPassword } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security";
import {
  CUSTOMER_COOKIE_NAME,
  getCustomerCookieOptions,
  normalizeBdPhone,
  signCustomerSession,
} from "@/lib/customer-auth";

const LoginSchema = z.object({
  phone: z.string().trim().min(10, "সঠিক বাংলাদেশি মোবাইল নম্বর দিন"),
  password: z.string().min(1, "পাসওয়ার্ড দিন"),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = await checkRateLimitAsync(`cust-login:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।" },
      { status: 429 }
    );
  }

  const parsed = LoginSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "সঠিক তথ্য দিন" },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizeBdPhone(parsed.data.phone);
  if (!normalizedPhone) {
    return NextResponse.json(
      { error: "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)" },
      { status: 400 }
    );
  }

  const customer = await prisma.customer.findUnique({ where: { phone: normalizedPhone } });
  if (!customer || !customer.passwordHash) {
    return NextResponse.json(
      { error: "এই নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি। Create Account থেকে নতুন অ্যাকাউন্ট খুলুন।" },
      { status: 401 }
    );
  }

  if (!verifyPassword(parsed.data.password, customer.passwordHash)) {
    return NextResponse.json(
      { error: "মোবাইল নম্বর বা পাসওয়ার্ড মেলেনি। আবার চেষ্টা করুন।" },
      { status: 401 }
    );
  }

  const token = signCustomerSession({
    uid: customer.id,
    name: customer.name,
    phone: customer.phone,
    provider: "phone",
  });

  const res = NextResponse.json({
    ok: true,
    customer: {
      uid: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email || null,
      provider: "phone",
    },
  });
  res.cookies.set(CUSTOMER_COOKIE_NAME, token, getCustomerCookieOptions());
  return res;
}
