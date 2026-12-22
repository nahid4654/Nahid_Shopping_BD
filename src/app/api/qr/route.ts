import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import crypto from "crypto";
import { requireAdminApi } from "@/lib/security";

export async function GET() {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const [tokens, buyers] = await Promise.all([
    prisma.parcelQrToken.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.loyaltyStamp.findMany({ orderBy: { lastScanAt: "desc" }, take: 200 }),
  ]);
  const scanned = tokens.filter((t) => t.isClaimed).length;
  return NextResponse.json({
    tokens,
    buyers,
    stats: {
      labelsPrinted: tokens.length,
      qrScanned: scanned,
      conversionPct: tokens.length ? Math.round((scanned / tokens.length) * 100) : 0,
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json();
  const expiryDays = Math.min(365, Math.max(1, Number(body.expiryDays || 30)));
  const token = "ns-" + crypto.randomBytes(6).toString("hex");
  const couponCode = "NS-" + crypto.randomInt(1000, 10000);
  const created = await prisma.parcelQrToken.create({
    data: {
      orderId: String(body.orderId),
      token,
      couponCode,
      offerType: body.offerType === "FIXED" ? "FIXED" : "PERCENT",
      offerValue: Math.max(0, Number(body.offerValue || 10)),
      minOrder: Math.max(0, Number(body.minOrder || 500)),
      expiresAt: new Date(Date.now() + expiryDays * 86400000),
    },
  });
  return NextResponse.json({ qrToken: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json();
  const updated = await prisma.parcelQrToken.update({
    where: { id: String(body.id) },
    data: { revoked: Boolean(body.revoked ?? true) },
  });
  return NextResponse.json({ qrToken: updated });
}
