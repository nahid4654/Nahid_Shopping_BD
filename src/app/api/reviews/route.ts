import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentStaff } from "@/lib/auth";
import { checkRateLimitAsync, requireAdminApi } from "@/lib/security";

const ReviewPostSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().trim().min(2).max(60),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(3).max(1000),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const rating = searchParams.get("rating");
  const staff = await getCurrentStaff();

  // Public visitors can ONLY see APPROVED reviews
  const statusFilter = staff
    ? status && status !== "ALL"
      ? { status: status as any }
      : {}
    : { status: "PUBLISHED" as const };

  const reviews = await prisma.review.findMany({
    where: {
      ...statusFilter,
      ...(rating ? { rating: Number(rating) } : {}),
    },
    include: { product: { select: { id: true, name: true, sku: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ reviews });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = await checkRateLimitAsync(`review:${ip}`, 5, 10 * 60 * 1000);
  if (!rl.ok) return NextResponse.json({ error: "Too many reviews submitted. Try later." }, { status: 429 });

  const parsed = ReviewPostSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review fields" }, { status: 400 });
  }
  const review = await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      authorName: parsed.data.authorName,
      rating: parsed.data.rating,
      body: parsed.data.body,
      status: "PENDING",
    },
  });
  return NextResponse.json({ review }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id, status, reply, body } = await req.json();
  const updated = await prisma.review.update({
    where: { id },
    data: {
      ...(status ? { status } : {}),
      ...(reply !== undefined ? { reply } : {}),
      ...(body !== undefined ? { body } : {}),
    },
  });
  return NextResponse.json({ review: updated });
}
