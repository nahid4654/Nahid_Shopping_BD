import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/auth";

export async function GET() {
  const flags = await prisma.featureFlag.findMany({ orderBy: { phase: "asc" } });
  return NextResponse.json({ flags });
}

export async function PATCH(req: Request) {
  const staff = await getCurrentStaff();
  if (!staff || staff.role === "Moderator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const updated = await prisma.featureFlag.upsert({
    where: { key: String(body.key) },
    update: { enabled: Boolean(body.enabled), ...(body.configJson !== undefined ? { configJson: String(body.configJson) } : {}) },
    create: { key: String(body.key), phase: String(body.phase || "Phase 1"), name: String(body.name || body.key), enabled: Boolean(body.enabled) },
  });
  return NextResponse.json({ flag: updated });
}
