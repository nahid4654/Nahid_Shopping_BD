import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/auth";
import { maskPhone } from "@/lib/security";

export async function GET() {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orders = await prisma.order.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
  });

  const isModerator = staff.role === "Moderator";
  const map = new Map<string, any>();
  for (const o of orders) {
    const row = map.get(o.phone) || {
      name: o.customerName,
      phone: isModerator ? maskPhone(o.phone) : o.phone,
      district: o.deliveryArea === "INSIDE_DHAKA" ? "Dhaka" : "Outside",
      orders: 0,
      delivered: 0,
      cancelled: 0,
      totalSpent: 0,
      lastOrderAt: o.createdAt,
    };
    row.orders += 1;
    if (o.status === "DELIVERED") row.delivered += 1;
    if (o.status === "CANCELLED" || o.status === "RETURNED") row.cancelled += 1;
    row.totalSpent += o.totalAmount;
    map.set(o.phone, row);
  }

  return NextResponse.json({ customers: Array.from(map.values()) });
}
