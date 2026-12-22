import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentStaff } from "@/lib/auth";
import { requireAdminApi } from "@/lib/security";

const SettingsPatchSchema = z.object({
  storeName: z.string().trim().min(1).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  deliveryInside: z.number().int().min(0).max(5000).optional(),
  deliverySuburbs: z.number().int().min(0).max(5000).optional(),
  deliveryOutside: z.number().int().min(0).max(5000).optional(),
  courierEstInside: z.number().int().min(0).max(5000).optional(),
  courierEstOutside: z.number().int().min(0).max(5000).optional(),
  packagingEst: z.number().int().min(0).max(1000).optional(),
  leadTimeDays: z.number().int().min(1).max(180).optional(),
  safetyStockDays: z.number().int().min(1).max(90).optional(),
  rateLimitPhoneHour: z.number().int().min(0).max(100).optional(),
});

export async function GET() {
  const settings = await prisma.shopSetting.upsert({ where: { id: 1 }, update: {}, create: {} });
  const staff = await getCurrentStaff();
  const isAdmin = Boolean(staff && (staff.role === "Administrator" || staff.role === "Admin"));

  if (!isAdmin) {
    // Public GET exposes ONLY storefront delivery & shop name (no internal cost estimates!)
    return NextResponse.json({
      settings: {
        storeName: settings.storeName,
        deliveryInside: settings.deliveryInside,
        deliverySuburbs: settings.deliverySuburbs,
        deliveryOutside: settings.deliveryOutside,
      },
    });
  }
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi(["Administrator"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = SettingsPatchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings fields", details: parsed.error.flatten() }, { status: 400 });
  }
  const settings = await prisma.shopSetting.upsert({
    where: { id: 1 },
    update: parsed.data,
    create: { ...parsed.data, id: 1 },
  });
  return NextResponse.json({ settings });
}
