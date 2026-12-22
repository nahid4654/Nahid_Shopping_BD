import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
export async function POST(req: Request) {
  const body = await req.json();
  const token = String(body.token || "").trim();
  const phone = String(body.phone || "").trim();
  const name = String(body.name || "Customer").trim();
  if (!token || !phone) {
    return NextResponse.json({ error: "Token and phone are required" }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const qr = await tx.parcelQrToken.findUnique({ where: { token } });
      if (!qr) throw new Error("NOT_FOUND");
      if (qr.revoked) throw new Error("REVOKED");
      if (qr.expiresAt < new Date()) throw new Error("EXPIRED");
      if (qr.isClaimed) throw new Error("ALREADY_CLAIMED");

      // Ensure order is not cancelled or returned
      const order = await tx.order.findFirst({ where: { orderNo: qr.orderId } });
      if (order && ["RETURNED", "CANCELLED"].includes(order.status)) {
        await tx.parcelQrToken.update({ where: { id: qr.id }, data: { revoked: true } });
        throw new Error("REVOKED");
      }

      const claimed = await tx.parcelQrToken.update({
        where: { id: qr.id, isClaimed: false },
        data: { isClaimed: true, claimedBy: name, claimedPhone: phone, claimedAt: new Date() },
      });

      const stampRow = await tx.loyaltyStamp.upsert({
        where: { phone },
        update: { stamps: { increment: 1 }, customerName: name, lastScanAt: new Date() },
        create: { phone, customerName: name, stamps: 1, lastScanAt: new Date() },
      });

      const giftUnlocked = stampRow.stamps >= 5;
      return {
        couponCode: giftUnlocked ? "GIFT-27" : claimed.couponCode,
        stamps: Math.min(5, stampRow.stamps),
        giftUnlocked,
      };
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e: any) {
    const code = e.message || "ERROR";
    const status = code === "ALREADY_CLAIMED" ? 409 : code === "NOT_FOUND" ? 404 : 400;
    return NextResponse.json({ error: code }, { status });
  }
}
