import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCurrentStaff, verifyOrderAmendToken } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const orderId = String(body.orderId || "").trim();
  const orderToken = String(body.orderToken || "").trim();
  const mode =
    body.mode === "full_online"
      ? "full_online"
      : body.mode === "partial_advance"
        ? "partial_advance"
        : "cod";
  const provider = String(body.provider || "SSLCommerz").trim();

  if (!orderId) {
    return NextResponse.json({ error: "orderId প্রয়োজন" }, { status: 400 });
  }

  // Require valid short-lived orderToken OR authenticated admin session
  const staff = await getCurrentStaff();
  const hasValidToken = Boolean(orderToken && verifyOrderAmendToken(orderToken, orderId));
  if (!staff && !hasValidToken) {
    return NextResponse.json(
      { error: "অনুমতি নেই। বৈধ orderToken অথবা অ্যাডমিন সেশন প্রয়োজন।" },
      { status: 401 }
    );
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    return NextResponse.json({ error: "অর্ডার পাওয়া যায়নি" }, { status: 404 });
  }

  // Block overwriting already-paid orders (409 Conflict)
  const existingPaid = await prisma.paymentTransaction.findFirst({
    where: { orderId: order.id, status: "PAID" },
  });
  if (existingPaid || (order.advancePaid > 0 && order.codDue === 0)) {
    return NextResponse.json(
      { error: "এই অর্ডারের পেমেন্ট আগেই সম্পন্ন হয়েছে।" },
      { status: 409 }
    );
  }

  // Always compute amounts from DB values (never trust client grandTotal/deliveryCharge)
  const grandTotal = order.totalAmount;
  const deliveryCharge = order.deliveryCharge;
  const advancePaid =
    mode === "full_online"
      ? grandTotal
      : mode === "partial_advance"
        ? deliveryCharge
        : 0;
  const codDue = Math.max(0, grandTotal - advancePaid);

  const tx = await prisma.paymentTransaction.create({
    data: {
      orderId: order.id,
      provider: mode === "cod" ? "COD" : provider,
      mode,
      amountPaid: advancePaid,
      codDue,
      status: mode === "cod" ? "PAID" : "PENDING",
    },
  });

  await prisma.order.update({
    where: { id: order.id },
    data: {
      paymentMethod: mode === "cod" ? "COD" : mode,
      advancePaid,
      codDue,
    },
  });

  const isSandbox = (process.env.PAYMENT_MODE || "sandbox") === "sandbox";
  return NextResponse.json({
    transaction: tx,
    advancePaid,
    codDue,
    sandboxMode: isSandbox,
    message: isSandbox
      ? "স্যান্ডবক্স মোড চালু আছে। লাইভ পেমেন্টের জন্য .env-এ গেটওয়ে কী সেট করুন।"
      : "পেমেন্ট সেশন শুরু হয়েছে।",
  });
}
