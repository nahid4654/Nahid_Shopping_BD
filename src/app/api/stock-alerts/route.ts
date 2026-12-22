import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimitAsync, requireAdminApi } from "@/lib/security";

const StockAlertSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().optional().nullable(),
  phone: z.string().trim().regex(/^01[3-9]\d{8}$/, "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন"),
  email: z.string().trim().email().optional().nullable(),
});

export async function GET() {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const alerts = await prisma.stockAlert.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return NextResponse.json({ alerts });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = await checkRateLimitAsync(`stock-alert:${ip}`, 10, 10 * 60 * 1000);
  if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const parsed = StockAlertSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }
  const alert = await prisma.stockAlert.create({
    data: {
      productId: parsed.data.productId,
      variantId: parsed.data.variantId || null,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
    },
  });
  return NextResponse.json({ alert }, { status: 201 });
}
