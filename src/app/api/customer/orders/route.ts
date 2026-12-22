import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/customer-auth";

export async function GET(req: Request) {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: "অনুগ্রহ করে আগে লগইন করুন" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const phone = searchParams.get("phone")?.replace(/\D/g, "").slice(-11);

  if (!phone || phone.length < 10) {
    return NextResponse.json({ orders: [], needsPhone: true });
  }

  const orders = await prisma.order.findMany({
    where: {
      deletedAt: null,
      phone: { endsWith: phone.slice(-10) },
    },
    select: {
      id: true,
      orderNo: true,
      status: true,
      totalAmount: true,
      deliveryCharge: true,
      advancePaid: true,
      codDue: true,
      courierName: true,
      trackingCode: true,
      createdAt: true,
      items: {
        select: { id: true, name: true, qty: true, unitPrice: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return NextResponse.json({ orders });
}
