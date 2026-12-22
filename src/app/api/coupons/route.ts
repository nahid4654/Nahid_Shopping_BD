import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { checkRateLimitAsync, requireAdminApi } from "@/lib/security";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code")?.trim().toUpperCase();
  const subtotal = Math.max(0, Number(searchParams.get("subtotal") || 0));

  if (code) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = await checkRateLimitAsync(`coupon:${ip}`, 20, 60 * 1000);
    if (!rl.ok) return NextResponse.json({ valid: false, error: "Too many requests" }, { status: 429 });

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon || !coupon.active) {
      return NextResponse.json({ valid: false, error: "কুপন কোডটি মেলেনি" }, { status: 404 });
    }
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      return NextResponse.json({ valid: false, error: "কুপনের মেয়াদ শেষ" }, { status: 400 });
    }
    if (coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json({ valid: false, error: "কুপনের ব্যবহার সীমা শেষ" }, { status: 400 });
    }
    if (subtotal < coupon.minOrder) {
      return NextResponse.json({ valid: false, error: `ন্যূনতম অর্ডার ৳${coupon.minOrder}` }, { status: 400 });
    }
    const discount =
      coupon.type === "PERCENT"
        ? Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount ?? 999999)
        : coupon.value;
    return NextResponse.json({
      valid: true,
      discount,
      coupon: {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        minOrder: coupon.minOrder,
        maxDiscount: coupon.maxDiscount,
      },
    });
  }

  // Full coupon list is strictly Administrator/Admin only
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const coupons = await prisma.coupon.findMany({ orderBy: { code: "asc" } });
  return NextResponse.json({ coupons });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json();
  const coupon = await prisma.coupon.create({
    data: {
      code: String(body.code).toUpperCase().trim(),
      type: body.type === "FIXED" ? "FIXED" : "PERCENT",
      value: Math.max(0, Number(body.value)),
      minOrder: Math.max(0, Number(body.minOrder || 0)),
      maxDiscount: body.maxDiscount ? Math.max(0, Number(body.maxDiscount)) : null,
      maxUses: Math.max(1, Math.floor(Number(body.maxUses || 100))),
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      active: true,
    },
  });
  return NextResponse.json({ coupon }, { status: 201 });
}
