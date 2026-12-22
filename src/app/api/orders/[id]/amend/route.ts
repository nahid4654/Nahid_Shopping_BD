import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCurrentStaff, verifyOrderAmendToken } from "@/lib/auth";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const orderToken = String(body.orderToken || "");

  // Require either authenticated admin session OR valid short-lived orderToken
  const staff = await getCurrentStaff();
  if (!staff && !verifyOrderAmendToken(orderToken, id)) {
    return NextResponse.json({ error: "Unauthorized: valid orderToken or admin session required" }, { status: 401 });
  }

  const productId = String(body.productId || "");
  const qty = Math.max(1, Math.min(20, Math.floor(Number(body.qty || 1))));

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.status !== "PENDING") return NextResponse.json({ error: "Order already locked for shipping" }, { status: 400 });
  if (Date.now() - order.createdAt.getTime() > 15 * 60000) {
    return NextResponse.json({ error: "15-minute add-on window expired" }, { status: 400 });
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.stock < qty) return NextResponse.json({ error: "Product out of stock" }, { status: 400 });

  const addAmt = product.price * qty;
  const addCost = product.costPrice * qty;
  const updated = await prisma.$transaction(async (tx) => {
    await tx.orderItem.create({
      data: {
        orderId: order.id,
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        unitCost: product.costPrice,
        qty,
      },
    });
    await tx.product.update({ where: { id: product.id }, data: { stock: { decrement: qty } } });
    return tx.order.update({
      where: { id: order.id },
      data: {
        subtotal: { increment: addAmt },
        totalAmount: { increment: addAmt },
        codDue: { increment: addAmt },
        totalCost: { increment: addCost },
      },
    });
  });

  return NextResponse.json({ ok: true, order: updated, extraDeliveryFee: 0 });
}
