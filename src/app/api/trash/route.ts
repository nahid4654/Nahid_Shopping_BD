import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { canDeleteOrRefund, getCurrentStaff } from "@/lib/auth";
import { maskPhone } from "@/lib/security";

export async function GET() {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const items = await prisma.order.findMany({
    where: { deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
  });

  const isModerator = staff.role === "Moderator";
  const enriched = items.map((o) => {
    const elapsedDays = o.deletedAt ? Math.floor((Date.now() - o.deletedAt.getTime()) / 86400000) : 0;
    const daysLeft = Math.max(0, 30 - elapsedDays);
    if (isModerator) {
      return {
        id: o.id,
        orderNo: o.orderNo,
        customerName: o.customerName,
        phone: maskPhone(o.phone),
        status: o.status,
        totalAmount: o.totalAmount,
        deletedAt: o.deletedAt,
        daysLeft,
      };
    }
    return { ...o, daysLeft };
  });
  return NextResponse.json({ items: enriched });
}

export async function DELETE(req: Request) {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canDeleteOrRefund(staff.role)) {
    return NextResponse.json({ error: "শুধুমাত্র Administrator স্থায়ীভাবে ডিলিট করতে পারবেন" }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (id === "ALL") {
    await prisma.order.deleteMany({ where: { deletedAt: { not: null } } });
    return NextResponse.json({ emptied: true });
  }
  if (!id) return NextResponse.json({ error: "Order id required" }, { status: 400 });
  await prisma.order.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
