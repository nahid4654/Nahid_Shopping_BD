import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import crypto from "crypto";
import { sha256Normalize, formatBdPhoneForMeta } from "@/lib/upgrades";
import { requireAdminApi } from "@/lib/security";

function hasValidInternalSecret(req: Request): boolean {
  const configured = process.env.INTERNAL_API_SECRET || "";
  const provided = req.headers.get("x-internal-secret") || "";
  if (!configured || !provided) return false;
  const a = Buffer.from(configured, "utf8");
  const b = Buffer.from(provided, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function GET() {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const logs = await prisma.metaCapiLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  return NextResponse.json({ logs });
}

export async function POST(req: Request) {
  if (!hasValidInternalSecret(req)) {
    const auth = await requireAdminApi(["Administrator", "Admin"]);
    if (!auth.ok) {
      return NextResponse.json({ error: "Forbidden: internal secret or admin session required" }, { status: auth.status });
    }
  }

  const body = await req.json();
  const eventId = String(body.eventId || "evt_" + Date.now());
  const eventName = String(body.eventName || "Purchase");
  const pixelId = process.env.META_PIXEL_ID;
  const token = process.env.META_CAPI_TOKEN;

  let statusCode = 200;
  let responseText = "Dry-run logged (set META_PIXEL_ID & META_CAPI_TOKEN)";
  if (pixelId && token) {
    const res = await fetch(`https://graph.facebook.com/v20.0/${pixelId}/events?access_token=${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: [
          {
            event_name: eventName,
            event_id: eventId,
            event_time: Math.floor(Date.now() / 1000),
            action_source: "website",
            user_data: {
              ph: body.phone ? [sha256Normalize(formatBdPhoneForMeta(body.phone))] : undefined,
              em: body.email ? [sha256Normalize(body.email)] : undefined,
              client_ip_address: body.ip || undefined,
              client_user_agent: body.userAgent || undefined,
              fbp: body.fbp || undefined,
              fbc: body.fbc || undefined,
            },
            custom_data: { currency: "BDT", value: Number(body.value || 0) },
          },
        ],
        ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
      }),
    });
    statusCode = res.status;
    responseText = (await res.text()).slice(0, 500);
  }
  const log = await prisma.metaCapiLog.create({
    data: { eventId, eventName, statusCode, response: responseText },
  });
  return NextResponse.json({ ok: statusCode < 400, log });
}
