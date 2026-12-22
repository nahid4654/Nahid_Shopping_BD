import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { canAccessFinance, getCurrentStaff } from "@/lib/auth";

export async function GET() {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canAccessFinance(staff.role)) {
    return NextResponse.json({ error: "Moderator রোলের জন্য Expenses লক করা আছে" }, { status: 403 });
  }
  const expenses = await prisma.expense.findMany({ orderBy: { date: "desc" } });
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  return NextResponse.json({ expenses, total });
}

export async function POST(req: Request) {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canAccessFinance(staff.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json();
  const expense = await prisma.expense.create({
    data: {
      date: body.date ? new Date(body.date) : new Date(),
      category: body.category,
      amount: Number(body.amount),
      note: body.note || null,
    },
  });
  return NextResponse.json({ expense }, { status: 201 });
}
