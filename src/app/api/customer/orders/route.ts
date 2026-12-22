import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/customer-auth";

export async function GET() {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: "অনুগ্রহ করে আগে লগইন করুন" }, { status: 401 });
  }

  // IDOR protection: arbitrary ?phone= lookup is strictly disabled until
  // Order records are linked to a verified customerEmail column via schema migration.
  // Customers can safely track individual orders via POST /api/orders/track
  // (requires orderNo + last 4 phone digits + rate limiting).
  return NextResponse.json({
    orders: [],
    email: customer.email,
    lookupDisabled: true,
    message:
      "নিরাপত্তার জন্য ফোন নম্বর দিয়ে সরাসরি অর্ডার খোঁজা বন্ধ রাখা হয়েছে। অর্ডার ট্র্যাক করতে /track পেজে অর্ডার নম্বর ও ফোনের শেষ ৪ ডিজিট দিন।",
  });
}
