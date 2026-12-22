import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/firebase-admin";
import {
  SESSION_COOKIE_NAME,
  StaffRole,
  getSessionCookieOptions,
  signSession,
} from "@/lib/auth";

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
      return NextResponse.json({ error: "Verified Gmail account required" }, { status: 403 });
    }

    const ownerEmail = (process.env.OWNER_ADMIN_EMAIL || "").trim().toLowerCase();
    let role: StaffRole | null = null;
    let userId = `fb:${decoded.uid}`;
    let name = decoded.name || email.split("@")[0];

    if (ownerEmail && email === ownerEmail) {
      role = "Administrator";
    } else {
      const staff = await prisma.staffWhitelist.findUnique({ where: { email } });
      if (!staff || staff.status !== "Active") {
        return NextResponse.json(
          { error: `Access Denied — ${email} Staff Whitelist-এ নেই বা Suspended আছে।` },
          { status: 403 }
        );
      }
      role = staff.role as StaffRole;
      userId = staff.id;
      name = staff.name;
    }

    // Unified standard session cookie (same cmbd_session used by getCurrentStaff() everywhere!)
    const sessionToken = signSession({ userId, name, email, role });
    const res = NextResponse.json({ ok: true, email, role, name });
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, getSessionCookieOptions());
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid or expired Firebase login token" }, { status: 401 });
  }
}
