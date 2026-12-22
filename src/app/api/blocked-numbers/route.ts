import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/auth";

export async function GET() {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const numbers = await prisma.blockedNumber.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ numbers });
}

export async function POST(req: Request) {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { phone, reason } = await req.json();
  const record = await prisma.blockedNumber.upsert({
    where: { phone },
    update: { reason: reason || null },
    create: { phone, reason: reason || null },
  });
  return NextResponse.json({ record }, { status: 201 });
}

export async function DELETE(req: Request) {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const phone = searchParams.get("phone");
  if (!phone) return NextResponse.json({ error: "Phone required" }, { status: 400 });
  await prisma.blockedNumber.delete({ where: { phone } });
  return NextResponse.json({ ok: true });
}
