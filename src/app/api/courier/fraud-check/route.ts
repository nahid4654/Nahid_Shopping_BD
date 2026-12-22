import { NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/auth";
import { checkBdCourierFraud } from "@/lib/courier-extra";
import { getFraudVerdict } from "@/lib/business-logic";

export async function POST(req: Request) {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { phone } = await req.json();
  if (!phone) return NextResponse.json({ error: "Phone required" }, { status: 400 });

  const raw = await checkBdCourierFraud(phone);
  const summary = (raw as any)?.courierData?.summary;
  const successPct = summary?.success_ratio ?? 0;

  return NextResponse.json({
    phone,
    successPct,
    verdict: getFraudVerdict(successPct),
    raw,
  });
}
