import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentCustomer, normalizeBdPhone } from "@/lib/customer-auth";

const ProfileUpdateSchema = z.object({
  name: z.string().trim().min(1, "নাম দিন").max(80),
  phone: z.string().trim().min(8, "সঠিক ফোন নম্বর দিন").max(20),
  district: z.string().trim().min(1).max(60),
  address: z.string().trim().min(5, "পূর্ণ ঠিকানা লিখুন").max(300),
});

export async function GET() {
  const session = await getCurrentCustomer();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orClause: any[] = [];
  if (session.email) orClause.push({ email: session.email.toLowerCase() });
  if (session.phone) orClause.push({ phone: session.phone });

  const customer = orClause.length
    ? await prisma.customer.findFirst({
        where: { OR: orClause },
        select: { id: true, name: true, phone: true, email: true, district: true, address: true },
      })
    : null;

  return NextResponse.json({
    profile: customer || {
      name: session.name || "",
      phone: session.phone || "",
      email: session.email || "",
      district: "ঢাকার ভেতরে",
      address: "",
    },
  });
}

export async function PATCH(req: Request) {
  const session = await getCurrentCustomer();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = ProfileUpdateSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "সঠিক তথ্য দিন" },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizeBdPhone(parsed.data.phone);
  if (!normalizedPhone) {
    return NextResponse.json({ error: "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)" }, { status: 400 });
  }

  const email = session.email ? session.email.toLowerCase() : undefined;
  const orClause: any[] = [{ phone: normalizedPhone }];
  if (email) orClause.push({ email });

  const existing = await prisma.customer.findFirst({ where: { OR: orClause } });

  const saved = existing
    ? await prisma.customer.update({
        where: { id: existing.id },
        data: {
          name: parsed.data.name,
          phone: normalizedPhone,
          ...(email && !existing.email ? { email } : {}),
          district: parsed.data.district,
          address: parsed.data.address,
        },
        select: { id: true, name: true, phone: true, email: true, district: true, address: true },
      })
    : await prisma.customer.create({
        data: {
          name: parsed.data.name,
          phone: normalizedPhone,
          email: email || null,
          district: parsed.data.district,
          address: parsed.data.address,
        },
        select: { id: true, name: true, phone: true, email: true, district: true, address: true },
      });

  return NextResponse.json({ profile: saved });
}
