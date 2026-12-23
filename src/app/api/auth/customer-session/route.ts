import { NextResponse } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/firebase-admin";
import {
  CUSTOMER_COOKIE_NAME,
  getCurrentCustomer,
  getCustomerCookieOptions,
  signCustomerSession,
} from "@/lib/customer-auth";

export async function GET() {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ customer: null });
  return NextResponse.json({
    customer: {
      uid: customer.uid,
      name: customer.name,
      email: customer.email || null,
      phone: customer.phone || null,
      provider: customer.provider || "google",
      picture: customer.picture || null,
    },
  });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const idToken = String(body.idToken || "");
  if (!idToken) {
    return NextResponse.json({ error: "Missing Firebase ID token" }, { status: 400 });
  }
  try {
    const decoded = await verifyFirebaseIdToken(idToken);
    const email = String(decoded.email || "").trim().toLowerCase();
    if (!email || !decoded.email_verified) {
      return NextResponse.json({ error: "ভেরিফায়েড Gmail অ্যাকাউন্ট প্রয়োজন" }, { status: 403 });
    }
    const name = decoded.name || email.split("@")[0];
    const picture = (decoded as any).picture || undefined;
    const token = signCustomerSession({
      uid: decoded.uid,
      email,
      name,
      provider: "google",
      picture,
    });
    const res = NextResponse.json({
      ok: true,
      customer: { uid: decoded.uid, email, name, phone: null, provider: "google", picture: picture || null },
    });
    res.cookies.set(CUSTOMER_COOKIE_NAME, token, getCustomerCookieOptions());
    return res;
  } catch {
    return NextResponse.json({ error: "লগইন যাচাই করা যায়নি। আবার চেষ্টা করুন।" }, { status: 401 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CUSTOMER_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
