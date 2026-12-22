import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { bookSteadfastParcel, sendBanglaSms } from "@/lib/integrations";
import { renderSmsTemplate } from "@/lib/business-logic";
import { getCurrentStaff } from "@/lib/auth";

export async function POST(req: Request) {
  const staff = await getCurrentStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized: admin login required" }, { status: 401 });
  }

  const { orderId } = await req.json().catch(() => ({}));
  if (!orderId) return NextResponse.json({ error: "orderId is required" }, { status: 400 });

  const order = await prisma.order.findUnique({ where: { id: String(orderId) } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  // Collect only remaining COD due at courier!
  const codToCollect = order.codDue > 0 || order.advancePaid > 0 ? order.codDue : order.totalAmount;

  const result = await bookSteadfastParcel({
    invoice: order.orderNo,
    recipient_name: order.customerName,
    recipient_phone: order.phone,
    recipient_address: order.address,
    cod_amount: codToCollect,
    note: order.customerNote || undefined,
  });

  const trackingCode = result?.consignment?.tracking_code || `SF${Date.now().toString().slice(-6)}`;

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      courierName: "Steadfast",
      trackingCode,
      status: "SHIPPED",
      timeline: { create: { message: `Booked with Steadfast (${trackingCode}) by ${staff.name}` } },
    },
  });

  const settings = await prisma.shopSetting.findUnique({ where: { id: 1 } });
  await sendBanglaSms(
    order.phone,
    renderSmsTemplate("shipped", {
      store: settings?.storeName || "Nahid Shopping Bd",
      order_no: order.orderNo,
      courier: "Steadfast",
      tracking: trackingCode,
    })
  );

  return NextResponse.json({ order: updated, trackingCode, codToCollect });
}
