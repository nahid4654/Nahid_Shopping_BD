import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { calculateProductMargin, calculateStockVelocity } from "@/lib/business-logic";
import { getCurrentStaff } from "@/lib/auth";
import { requireAdminApi } from "@/lib/security";

function toPublicProductDto(p: any) {
  return {
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    name: p.name,
    shortDesc: p.shortDesc,
    fullDesc: p.fullDesc,
    categoryId: p.categoryId,
    category: p.category,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    stock: p.stock,
    visible: p.visible,
    displayLevel: p.displayLevel,
    tags: p.tags,
    images: p.images,
    variants: p.variants,
    createdAt: p.createdAt,
  };
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const category = url.searchParams.get("category");
  const q = url.searchParams.get("q")?.trim();
  const staff = await getCurrentStaff();
  const isFinanceViewer = Boolean(staff && (staff.role === "Administrator" || staff.role === "Admin"));

  const settings = await prisma.shopSetting.findUnique({ where: { id: 1 } });
  const products = await prisma.product.findMany({
    where: {
      ...(!staff ? { visible: true } : {}),
      ...(category && category !== "all" ? { category: { slug: category } } : {}),
      ...(q
        ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] }
        : {}),
    },
    include: { category: true, variants: true },
    orderBy: [{ displayLevel: "asc" }, { createdAt: "desc" }],
  });

  if (!isFinanceViewer) {
    return NextResponse.json({ products: products.map(toPublicProductDto) });
  }

  const enriched = products.map((p) => ({
    ...p,
    margin: calculateProductMargin(p.price, p.costPrice),
    velocity: calculateStockVelocity({
      stock: p.stock,
      soldLast30Days: p.soldLast30Days,
      leadTimeDays: settings?.leadTimeDays ?? 10,
      safetyStockDays: settings?.safetyStockDays ?? 7,
    }),
  }));

  return NextResponse.json({ products: enriched });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json();
  const product = await prisma.product.create({
    data: {
      sku: String(body.sku).trim(),
      slug: String(body.slug || body.sku).toLowerCase().trim(),
      name: String(body.name).trim(),
      shortDesc: body.shortDesc || null,
      fullDesc: body.fullDesc || null,
      categoryId: String(body.categoryId),
      price: Math.max(0, Number(body.price)),
      compareAtPrice: body.compareAtPrice ? Math.max(0, Number(body.compareAtPrice)) : null,
      costPrice: Math.max(0, Number(body.costPrice)),
      stock: Math.max(0, Math.floor(Number(body.stock || 0))),
      displayLevel: body.displayLevel || "C",
      tags: Array.isArray(body.tags) ? body.tags : [],
      images: Array.isArray(body.images) ? body.images : [],
      oldWordpressUrl: body.oldWordpressUrl || null,
    },
  });
  return NextResponse.json({ product }, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => ({}));
  if (body.deleteAllSample === true) {
    if (auth.role !== "Administrator") {
      return NextResponse.json({ error: "শুধুমাত্র Administrator সব স্যাম্পল পণ্য ডিলিট করতে পারবেন" }, { status: 403 });
    }
    const res = await prisma.product.deleteMany({ where: { tags: { has: "sample" } } });
    return NextResponse.json({ ok: true, deletedCount: res.count });
  }
  const ids: string[] = Array.isArray(body.ids) ? body.ids.map(String) : [];
  if (ids.length === 0) {
    return NextResponse.json({ error: "No product IDs provided" }, { status: 400 });
  }
  const res = await prisma.product.deleteMany({ where: { id: { in: ids } } });
  return NextResponse.json({ ok: true, deletedCount: res.count });
}
