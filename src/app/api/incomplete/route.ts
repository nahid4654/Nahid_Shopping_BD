import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimitAsync } from "@/lib/security";

const IncompleteSchema = z.object({
  name: z.string().max(120).optional().default(""),
  phone: z.string().regex(/^01[3-9]\d{8}$/, "Invalid Bangladesh phone number"),
  address: z.string().max(400).optional().default(""),
  itemsJson: z.string().max(8000).optional().default("[]"),
  cartTotal: z.number().int().min(0).max(5000000).optional().default(0),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = await checkRateLimitAsync(`incomplete:${ip}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const raw = await req.json().catch(() => ({}));
  const parsed = IncompleteSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.issues }, { status: 400 });
  }

  const { name, phone, address, itemsJson, cartTotal } = parsed.data;
  const existing = await prisma.incompleteOrder.findFirst({ where: { phone } });
  if (existing) {
    const updated = await prisma.incompleteOrder.update({
      where: { id: existing.id },
      data: { name, address, itemsJson, cartTotal },
    });
    return NextResponse.json({ record: updated });
  }
  const created = await prisma.incompleteOrder.create({
    data: { name, phone, address, itemsJson, cartTotal },
  });
  return NextResponse.json({ record: created }, { status: 201 });
}
