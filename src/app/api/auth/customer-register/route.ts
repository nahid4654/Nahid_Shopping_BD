import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/security";
import {
  CUSTOMER_COOKIE_NAME,
  getCustomerCookieOptions,
  normalizeBdPhone,
  signCustomerSession,
} from "@/lib/customer-auth";

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "নাম কমপক্ষে ২ অক্ষরের হতে হবে").max(80),
  phone: z.string().trim().min(10, "সঠিক বাংলাদেশি মোবাইল নম্বর দিন"),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে").max(100),
  confirmPassword: z.string().min(6, "পাসওয়ার্ডটি আবার লিখুন"),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = await checkRateLimitAsync(`cust-reg:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "অনেকবার চেষ্টা করা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।" },
      { status: 429 }
    );
  }

  const parsed = RegisterSchema.safeParse(await req.json().catch(() => ({})));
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

  if (parsed.data.password !== parsed.data.confirmPassword) {
    return NextResponse.json(
      { error: "দুটি পাসওয়ার্ড এক নয়। আবার মিলিয়ে লিখুন।" },
      { status: 400 }
    );
  }

  const existing = await prisma.customer.findUnique({ where: { phone: normalizedPhone } });
  if (existing && existing.passwordHash) {
    return NextResponse.json(
      { error: "এই নম্বর দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। Sign In ট্যাব থেকে লগইন করুন।" },
      { status: 409 }
    );
  }

  const passwordHash = hashPassword(parsed.data.password);
  const customer = existing
    ? await prisma.customer.update({
        where: { id: existing.id },
        data: { name: parsed.data.name, passwordHash },
      })
    : await prisma.customer.create({
        data: { name: parsed.data.name, phone: normalizedPhone, passwordHash },
      });

  const token = signCustomerSession({
    uid: customer.id,
    name: customer.name,
    phone: customer.phone,
    provider: "phone",
  });

  const res = NextResponse.json(
    {
      ok: true,
      customer: {
        uid: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email || null,
        provider: "phone",
      },
    },
    { status: 201 }
  );
  res.cookies.set(CUSTOMER_COOKIE_NAME, token, getCustomerCookieOptions());
  return res;
}
