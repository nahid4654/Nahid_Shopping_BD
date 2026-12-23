import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/customer-auth";

export async function GET() {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: "অনুগ্রহ করে আগে লগইন করুন" }, { status: 401 });
  }

  if (!customer.phone) {
    return NextResponse.json({
      orders: [],
      needsPhoneLink: true,
      message: "অর্ডার হিস্ট্রি দেখতে /track পেজে অর্ডার নম্বর ও ফোনের শেষ ৪ ডিজিট দিন।",
    });
  }

  const orders = await prisma.order.findMany({
    where: {
      deletedAt: null,
      phone: customer.phone,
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
