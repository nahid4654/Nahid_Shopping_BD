import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentStaff } from "@/lib/auth";
import { requireAdminApi } from "@/lib/security";
import { deleteFromR2ByUrl } from "@/lib/r2-storage";

function isSafeUrlOrPath(val: string): boolean {
  const s = val.trim();
  if (!s) return false;
  // Allow relative paths starting with a single "/" (block protocol-relative "//")
  if (s.startsWith("/") && !s.startsWith("//")) return true;
  // Allow only https:// URLs (blocks javascript:, data:, http:, vbscript:, etc.)
  try {
    const u = new URL(s);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

const SafeUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(isSafeUrlOrPath, "শুধু / দিয়ে শুরু রিলেটিভ পাথ অথবা https:// URL ব্যবহার করুন");

const OptionalSafeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || isSafeUrlOrPath(v), "শুধু / দিয়ে শুরু রিলেটিভ পাথ অথবা https:// URL ব্যবহার করুন")
  .optional()
  .nullable();

const TargetTypeSchema = z.enum(["Product", "Category", "Custom Link", "Other", "All"]);

const CreateBannerSchema = z.object({
  title: z.string().trim().min(1, "শিরোনাম দিন").max(120),
  badge: z.string().trim().max(40).optional().nullable(),
  subtitle: z.string().trim().max(220).optional().nullable(),
  ctaText: z.string().trim().max(40).optional().nullable(),
  imageUrl: SafeUrlSchema,
  mobileImageUrl: OptionalSafeUrlSchema,
  targetType: TargetTypeSchema.default("All"),
  targetValue: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.number().int().min(1).max(999).default(1),
  active: z.boolean().default(true),
}).superRefine((data, ctx) => {
  if ((data.targetType === "Custom Link" || data.targetType === "Other") && data.targetValue) {
    if (!isSafeUrlOrPath(data.targetValue)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetValue"],
        message: "কাস্টম লিংকে শুধু / পাথ বা https:// URL অনুমোদিত",
      });
    }
  }
});

const PatchBannerSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(120).optional(),
  badge: z.string().trim().max(40).optional().nullable(),
  subtitle: z.string().trim().max(220).optional().nullable(),
  ctaText: z.string().trim().max(40).optional().nullable(),
  imageUrl: SafeUrlSchema.optional(),
  mobileImageUrl: OptionalSafeUrlSchema,
  targetType: TargetTypeSchema.optional(),
  targetValue: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.number().int().min(1).max(999).optional(),
  active: z.boolean().optional(),
}).superRefine((data, ctx) => {
  if ((data.targetType === "Custom Link" || data.targetType === "Other") && data.targetValue) {
    if (!isSafeUrlOrPath(data.targetValue)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetValue"],
        message: "কাস্টম লিংকে শুধু / পাথ বা https:// URL অনুমোদিত",
      });
    }
  }
});

export async function GET() {
  const staff = await getCurrentStaff();
  const isAdmin = Boolean(staff && (staff.role === "Administrator" || staff.role === "Admin"));

  const banners = await prisma.banner.findMany({
    where: isAdmin ? {} : { active: true },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
  });
  return NextResponse.json({ banners });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = CreateBannerSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ব্যানার তথ্য সঠিক নয়" },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const banner = await prisma.banner.create({
    data: {
      title: d.title,
      badge: d.badge || null,
      subtitle: d.subtitle || null,
      ctaText: d.ctaText || null,
      imageUrl: d.imageUrl,
      mobileImageUrl: d.mobileImageUrl || null,
      targetType: d.targetType,
      targetValue: d.targetValue || null,
      sortOrder: d.sortOrder,
      active: d.active,
    },
  });
  return NextResponse.json({ banner }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const parsed = PatchBannerSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ব্যানার আপডেট তথ্য সঠিক নয়" },
      { status: 400 }
    );
  }
  const { id, ...fields } = parsed.data;
  const data: Record<string, any> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined) data[k] = v === "" ? null : v;
  }

  const banner = await prisma.banner.update({
    where: { id },
    data,
  });
  return NextResponse.json({ banner });
}

export async function DELETE(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Banner id প্রয়োজন" }, { status: 400 });

  const existing = await prisma.banner.findUnique({
    where: { id },
    select: { imageUrl: true, mobileImageUrl: true },
  });
  await prisma.banner.delete({ where: { id } });

  if (existing) {
    await Promise.all([
      deleteFromR2ByUrl(existing.imageUrl),
      deleteFromR2ByUrl(existing.mobileImageUrl),
    ]);
  }
  return NextResponse.json({ ok: true });
}
