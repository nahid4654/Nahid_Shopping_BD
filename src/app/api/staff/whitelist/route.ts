import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/security";
import { NextResponse } from "next/server";
import { z } from "zod";

const CreateStaffSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  name: z.string().trim().min(1).max(80).default("Staff Member"),
  role: z.enum(["Admin", "Moderator"]).default("Moderator"),
});

const UpdateStaffSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["Active", "Suspended"]),
});

export async function GET() {
  const auth = await requireAdminApi(["Administrator"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const staff = await prisma.staffWhitelist.findMany({
    select: { id: true, email: true, name: true, role: true, status: true, isOwner: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  // Never expose ADMIN_BASE_PATH in API responses!
  return NextResponse.json({ staff });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi(["Administrator"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = CreateStaffSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid Gmail address and fields required" }, { status: 400 });
  }
  const { email, name, role } = parsed.data;
  const existing = await prisma.staffWhitelist.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Email already whitelisted" }, { status: 409 });
  }
  const created = await prisma.staffWhitelist.create({
    data: { email, name, role, status: "Active", isOwner: false },
  });
  return NextResponse.json({ staff: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi(["Administrator"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = UpdateStaffSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
  const { id, status } = parsed.data;
  const target = await prisma.staffWhitelist.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (target.isOwner) {
    return NextResponse.json(
      { error: "Owner account is protected and cannot be suspended or deleted" },
      { status: 403 }
    );
  }
  const updated = await prisma.staffWhitelist.update({ where: { id }, data: { status } });
  return NextResponse.json({ staff: updated });
}
