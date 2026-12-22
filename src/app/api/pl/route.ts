import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { canAccessFinance, getCurrentStaff } from "@/lib/auth";

export async function GET(req: Request) {
  const staff = await getCurrentStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canAccessFinance(staff.role)) {
    return NextResponse.json({ error: "Moderator রোলের জন্য Profit & loss লক করা আছে" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "month"; // today | 7d | month | 30d | year
  const now = new Date();
  let start = new Date(now.getFullYear(), now.getMonth(), 1);
  if (range === "today") start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === "7d") start = new Date(Date.now() - 7 * 86400000);
  if (range === "30d") start = new Date(Date.now() - 30 * 86400000);
  if (range === "year") start = new Date(now.getFullYear(), 0, 1);

  const delivered = await prisma.order.findMany({
    where: { deletedAt: null, status: "DELIVERED", createdAt: { gte: start } },
  });
  const expenses = await prisma.expense.findMany({
    where: { date: { gte: start } },
  });

  const sales = delivered.reduce((s, o) => s + o.subtotal - o.discount, 0);
  const cogs = delivered.reduce((s, o) => s + o.totalCost, 0);
  const courierCost = delivered.reduce((s, o) => s + o.courierActual, 0);
  const packagingCost = delivered.reduce((s, o) => s + o.packagingActual, 0);
  const paymentFees = delivered.reduce((s, o) => s + o.feeActual, 0);
  const deliveryEarned = delivered.reduce((s, o) => s + o.deliveryCharge, 0);
  const businessExpenses = expenses.reduce((s, e) => s + e.amount, 0);

  const netProfit = sales + deliveryEarned - cogs - courierCost - packagingCost - paymentFees - businessExpenses;
  const marginPct = sales > 0 ? Number(((netProfit / sales) * 100).toFixed(1)) : 0;

  return NextResponse.json({
    range,
    orderCount: delivered.length,
    waterfall: { sales, deliveryEarned, cogs, courierCost, packagingCost, paymentFees, businessExpenses, netProfit, marginPct },
  });
}
