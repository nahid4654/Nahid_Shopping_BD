import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/security";

export async function GET() {
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ categories });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json();
  const category = await prisma.category.create({
    data: {
      slug: String(body.slug),
      name: String(body.name),
      imageUrl: body.imageUrl || null,
      sortOrder: Number(body.sortOrder || 1),
      visible: body.visible !== false,
      isOffer: Boolean(body.isOffer),
    },
  });
  return NextResponse.json({ category }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id, name, sortOrder, visible } = await req.json();
  const category = await prisma.category.update({
    where: { id },
    data: {
      ...(name !== undefined ? { name: String(name) } : {}),
      ...(sortOrder !== undefined ? { sortOrder: Number(sortOrder) } : {}),
      ...(visible !== undefined ? { visible: Boolean(visible) } : {}),
    },
  });
  return NextResponse.json({ category });
}
