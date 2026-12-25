import { NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const staff = await getCurrentStaff();
  const isAdmin = Boolean(
    staff && ["Administrator", "Admin", "Moderator"].includes(staff.role)
  );
  return NextResponse.json({ isAdmin });
}
