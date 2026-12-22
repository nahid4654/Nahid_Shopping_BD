import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { calculateOrderNetProfit } from "@/lib/business-logic";
import { canAccessFinance, canDeleteOrRefund, getCurrentStaff } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  // Restrict financial & restore fields to Administrator / Admin only
  const touchingFinanceOrRestore =
    body.discount !== undefined ||
    body.courierActual !== undefined ||
    body.packagingActual !== undefined ||
    body.feeActual !== undefined ||
    body.restore !== undefined;

  if (touchingFinanceOrRestore && !canAccessFinance(staff.role)) {
    return NextResponse.json(
      { error: "Forbidden: Moderator cannot edit discount, costs, fees, or restore orders" },
      { status: 403 }
    );
  }

  const existing = await prisma.order.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const courierActual = body.courierActual ?? existing.courierActual;
  const packagingActual = body.packagingActual ?? existing.packagingActual;
  const feeActual = body.feeActual ?? existing.feeActual;
  const discount = body.discount ?? existing.discount;

  const netProfit = calculateOrderNetProfit({
    subtotal: existing.subtotal,
    discount,
    productCost: existing.totalCost,
    deliveryCharge: existing.deliveryCharge,
    courierActual,
    packagingActual,
    feeActual,
  });

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: body.status ?? existing.status,
      internalNote: body.internalNote ?? existing.internalNote,
      customerNote: body.customerNote ?? existing.customerNote,
      courierActual,
      packagingActual,
      feeActual,
      discount,
      netProfit,
      deletedAt: body.restore ? null : existing.deletedAt,
      timeline: body.status && body.status !== existing.status
        ? { create: { message: `Status updated to ${body.status} by ${staff.name}` } }
        : body.restore
          ? { create: { message: `Restored from Trash by ${staff.name}` } }
          : undefined,
    },
    include: { items: true, timeline: { orderBy: { createdAt: "desc" } } },
  });

  return NextResponse.json({ order: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canDeleteOrRefund(staff.role)) {
    return NextResponse.json({ error: "শুধুমাত্র Administrator ডিলিট করতে পারবেন" }, { status: 403 });
  }
  const { id } = await params;
  await prisma.order.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      timeline: { create: { message: `Moved to Trash (30 days) by ${staff.name}` } },
    },
  });
  return NextResponse.json({ ok: true });
}
