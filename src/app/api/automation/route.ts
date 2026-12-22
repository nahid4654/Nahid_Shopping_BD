import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/security";
import {
  DEFAULT_AUTOMATION_THRESHOLDS,
  evaluateOrderAutomation,
  shouldTriggerLowStockAlert,
} from "@/lib/automation-rules";

export async function GET() {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  return NextResponse.json({
    thresholds: DEFAULT_AUTOMATION_THRESHOLDS,
    rules: [
      { key: "vip_5000", description: "অর্ডার ৳৫,০০০ বা বেশি হলে VIP ট্যাগ ও টেলিগ্রাম অ্যালার্ট", enabled: true },
      { key: "low_stock_5", description: "স্টক ৫ বা কম হলে রিস্টক নোটিফিকেশন", enabled: true },
      { key: "loyal_3", description: "৩ বা বেশি অর্ডারে লয়াল বায়ার ব্যাজ", enabled: true },
      { key: "launchpad_sched", description: "ক্যাম্পেইন শিডিউলার (ফেজ ২)", enabled: false },
      { key: "wholesale_b2b", description: "হোলসেল বা B2B প্রাইসিং (ফেজ ৩)", enabled: false },
    ],
  });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi(["Administrator", "Admin"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => ({}));
  const evalResult = evaluateOrderAutomation({
    orderTotalBdt: Number(body.orderTotalBdt || 0),
    customerPriorOrderCount: Number(body.customerPriorOrderCount || 0),
  });
  const lowStock = typeof body.stockQty === "number" ? shouldTriggerLowStockAlert(body.stockQty) : false;
  return NextResponse.json({ ...evalResult, lowStockAlert: lowStock });
}
