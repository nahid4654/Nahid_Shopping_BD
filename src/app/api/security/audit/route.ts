import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/security";

export async function GET() {
  const auth = await requireAdminApi(["Administrator"]);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const logs = await prisma.auditLog
    .findMany({ orderBy: { createdAt: "desc" }, take: 100 })
    .catch(() => []);
  return NextResponse.json({ logs });
}
