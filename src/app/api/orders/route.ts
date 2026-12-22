import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import crypto from "crypto";
import { calculateOrderNetProfit, renderSmsTemplate } from "@/lib/business-logic";
import { sendBanglaSms, sendTelegramOrderAlert } from "@/lib/integrations";
import { getCurrentStaff, signOrderAmendToken } from "@/lib/auth";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { maskPhone } from "@/lib/security";

export async function GET(req: Request) {
  const staff = await getCurrentStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim();

  const orders = await prisma.order.findMany({
    where: {
      deletedAt: null,
      ...(status && status !== "ALL" ? { status: status as any } : {}),
      ...(q
        ? {
            OR: [
              { orderNo: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
              { customerName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { items: true, timeline: { orderBy: { createdAt: "desc" } } },
    orderBy: { createdAt: "desc" },
  });

  if (staff.role === "Moderator") {
    const safeOrders = orders.map((o) => ({
      id: o.id,
      orderNo: o.orderNo,
      customerName: o.customerName,
      phone: maskPhone(o.phone),
      address: o.address,
      deliveryArea: o.deliveryArea,
      status: o.status,
      subtotal: o.subtotal,
      discount: o.discount,
      deliveryCharge: o.deliveryCharge,
      totalAmount: o.totalAmount,
      advancePaid: o.advancePaid,
      codDue: o.codDue,
      courierName: o.courierName,
      trackingCode: o.trackingCode,
      customerNote: o.customerNote,
      items: o.items.map((it) => ({
        id: it.id,
        productId: it.productId,
        name: it.name,
        qty: it.qty,
        unitPrice: it.unitPrice,
      })),
      timeline: o.timeline,
      createdAt: o.createdAt,
    }));
    return NextResponse.json({ orders: safeOrders });
  }

  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const customerName = String(body.customerName || "").trim();
  const phone = String(body.phone || "").trim();
  const address = String(body.address || "").trim();
  const deliveryArea =
    body.deliveryArea === "SUBURBS"
      ? "SUBURBS"
      : body.deliveryArea === "OUTSIDE_DHAKA"
        ? "OUTSIDE_DHAKA"
        : "INSIDE_DHAKA";
  const rawItems = Array.isArray(body.items) ? body.items : [];
  const couponCode = body.couponCode ? String(body.couponCode).trim().toUpperCase() : null;
  const turnstileToken = String(body.turnstileToken || "");

  if (!customerName || !phone || !address || !rawItems.length) {
    return NextResponse.json({ error: "Missing required order fields" }, { status: 400 });
  }

  const staff = await getCurrentStaff();
  const isManual = Boolean(body.isManual && staff);

  // Layer 1: Mandatory Cloudflare Turnstile for all public orders (fail-closed)
  if (!isManual) {
    if (!turnstileToken) {
      return NextResponse.json({ error: "Turnstile verification token required" }, { status: 403 });
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ok = await verifyTurnstileToken(turnstileToken, ip);
    if (!ok) {
      return NextResponse.json({ error: "Bot verification failed" }, { status: 403 });
    }
  }

  // Layer 2: Blocked Number Check
  if (!isManual) {
    const blocked = await prisma.blockedNumber.findUnique({ where: { phone } });
    if (blocked) {
      return NextResponse.json({ error: "Number is blocked due to fake order history" }, { status: 403 });
    }
  }

  const settings = await prisma.shopSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {},
  });

  // Layer 3: Rate Limit (Phone: 3/hr)
  if (!isManual && settings.rateLimitPhoneHour > 0) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await prisma.order.count({
      where: { phone, isManual: false, createdAt: { gte: oneHourAgo } },
    });
    if (recentCount >= settings.rateLimitPhoneHour) {
      return NextResponse.json(
        { error: "একই নম্বর থেকে অল্প সময়ে অনেকবার চেষ্টা করা হয়েছে। ১ ঘণ্টা পরে আবার চেষ্টা করুন।" },
        { status: 429 }
      );
    }
  }

  // ALWAYS fetch real prices & costs from DB (never trust browser prices!)
  const productIds = rawItems.map((it: any) => String(it.productId || "")).filter(Boolean);
  const dbProducts = await prisma.product.findMany({ where: { id: { in: productIds } } });
  const productMap = new Map(dbProducts.map((p) => [p.id, p]));

  const verifiedItems: Array<{ productId: string; name: string; unitPrice: number; unitCost: number; qty: number }> = [];
  for (const it of rawItems) {
    const pid = String(it.productId || "");
    const qty = Math.max(1, Math.min(50, Math.floor(Number(it.qty || 1))));
    const prod = productMap.get(pid);
    if (!prod) {
      return NextResponse.json({ error: `Invalid product ID: ${pid}` }, { status: 400 });
    }
    verifiedItems.push({
      productId: prod.id,
      name: prod.name,
      unitPrice: prod.price,
      unitCost: prod.costPrice,
      qty,
    });
  }

  const subtotal = verifiedItems.reduce((s, it) => s + it.unitPrice * it.qty, 0);
  const totalCost = verifiedItems.reduce((s, it) => s + it.unitCost * it.qty, 0);
  const deliveryCharge =
    deliveryArea === "INSIDE_DHAKA"
      ? settings.deliveryInside
      : deliveryArea === "SUBURBS"
        ? settings.deliverySuburbs
        : settings.deliveryOutside;

  const courierActual =
    deliveryArea === "INSIDE_DHAKA" ? settings.courierEstInside : settings.courierEstOutside;

  // Collision-free orderNo (avoids prisma.order.count() race condition on concurrent orders/deletes)
  const suffix = `${Date.now().toString(36).toUpperCase().slice(-4)}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const orderNo = `NS-${suffix}`;

  const order = await prisma.$transaction(async (tx) => {
    let discount = 0;
    let appliedCoupon: string | null = null;

    if (couponCode) {
      const cp = await tx.coupon.findUnique({ where: { code: couponCode } });
      const now = new Date();
      if (
        cp &&
        cp.active &&
        (!cp.expiresAt || cp.expiresAt >= now) &&
        subtotal >= cp.minOrder &&
        cp.usedCount < cp.maxUses
      ) {
        const updated = await tx.coupon.updateMany({
          where: { id: cp.id, usedCount: { lt: cp.maxUses }, active: true },
          data: { usedCount: { increment: 1 } },
        });
        if (updated.count === 1) {
          discount =
            cp.type === "PERCENT"
              ? Math.min(Math.round((subtotal * cp.value) / 100), cp.maxDiscount ?? 999999)
              : cp.value;
          appliedCoupon = cp.code;
        }
      }
    }

    const totalAmount = Math.max(0, subtotal - discount + deliveryCharge);
    const netProfit = calculateOrderNetProfit({
      subtotal,
      discount,
      productCost: totalCost,
      deliveryCharge,
      courierActual,
      packagingActual: settings.packagingEst,
      feeActual: 8,
    });

    return tx.order.create({
      data: {
        orderNo,
        customerName,
        phone,
        address,
        deliveryArea,
        isManual,
        subtotal,
        discount,
        couponCode: appliedCoupon,
        deliveryCharge,
        totalAmount,
        advancePaid: 0,
        codDue: totalAmount,
        totalCost,
        courierActual,
        packagingActual: settings.packagingEst,
        feeActual: 8,
        netProfit,
        items: { create: verifiedItems },
        timeline: { create: { message: isManual ? `Manual order created by ${staff?.name}` : "Order received (COD)" } },
      },
      include: { items: true },
    });
  });

  await prisma.incompleteOrder.deleteMany({ where: { phone } });

  await sendTelegramOrderAlert(
    `New Order ${order.orderNo} | ${customerName} · ${phone} | ${address} | Total: ৳${order.totalAmount} COD`
  );
  const smsText = renderSmsTemplate("newOrder", {
    store: settings.storeName,
    name: customerName,
    order_no: order.orderNo,
    total: `৳${order.totalAmount}`,
  });
  await sendBanglaSms(phone, smsText);

  const orderToken = signOrderAmendToken(order.id);
  return NextResponse.json({ order, orderToken }, { status: 201 });
}
