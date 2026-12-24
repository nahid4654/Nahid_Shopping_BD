import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/auth";
import { requireAdminApi } from "@/lib/security";
import { deleteFromR2ByUrl } from "@/lib/r2-storage";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const staff = await getCurrentStaff();
  const isFinanceViewer = Boolean(staff && (staff.role === "Administrator" || staff.role === "Admin"));

  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true, variants: true },
  });
  if (!product || (!product.visible && !staff)) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  if (!isFinanceViewer) {
    const { costPrice: _c, soldLast30Days: _s, ...publicProduct } = product;
    return NextResponse.json({ product: publicProduct });
  }
  return NextResponse.json({ product });
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  const body = await req.json();
  const product = await prisma.product.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: String(body.name) } : {}),
      ...(body.price !== undefined ? { price: Math.max(0, Number(body.price)) } : {}),
      ...(body.compareAtPrice !== undefined ? { compareAtPrice: body.compareAtPrice ? Math.max(0, Number(body.compareAtPrice)) : null } : {}),
      ...(body.costPrice !== undefined ? { costPrice: Math.max(0, Number(body.costPrice)) } : {}),
      ...(body.stock !== undefined ? { stock: Math.max(0, Math.floor(Number(body.stock))) } : {}),
      ...(body.visible !== undefined ? { visible: Boolean(body.visible) } : {}),
      ...(body.displayLevel !== undefined ? { displayLevel: String(body.displayLevel) } : {}),
      ...(body.categoryId !== undefined ? { categoryId: String(body.categoryId) } : {}),
    },
  });
  return NextResponse.json({ product });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({
    where: { id },
    select: { images: true, variants: { select: { imageUrl: true } } },
  });
  await prisma.product.delete({ where: { id } });

  if (existing) {
    const urls = [
      ...(existing.images || []),
      ...existing.variants.map((v) => v.imageUrl).filter(Boolean),
    ];
    await Promise.all(urls.map((u) => deleteFromR2ByUrl(u)));
  }
  return NextResponse.json({ ok: true, deletedId: id });
}
