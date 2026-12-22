import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
import { requireAdminApi } from "@/lib/security";

export async function GET() {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const users = await prisma.staffUser.findMany({
    select: { id: true, name: true, email: true, role: true, suspended: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi(["Administrator"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "শুধুমাত্র Administrator স্টাফ যোগ করতে পারবেন" }, { status: auth.status });
  }
  const { name, email, password, role } = await req.json();
  const user = await prisma.staffUser.create({
    data: { name, email: String(email).toLowerCase(), passwordHash: hashPassword(password), role },
    select: { id: true, name: true, email: true, role: true, suspended: true },
  });
  return NextResponse.json({ user }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi(["Administrator"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id, suspended } = await req.json();
  const user = await prisma.staffUser.update({
    where: { id },
    data: { suspended: Boolean(suspended) },
    select: { id: true, name: true, email: true, role: true, suspended: true },
  });
  return NextResponse.json({ user });
}
