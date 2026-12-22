// Nahid Shopping Bd — Core Business Logic & Formulas (P09, P20, P23, P36, P37, P43, P44)

export function calculateOrderNetProfit(params: {
  subtotal: number;
  discount?: number;
  productCost: number;
  deliveryCharge: number;
  courierActual: number;
  packagingActual: number;
  feeActual: number;
}): number {
  const {
    subtotal,
    discount = 0,
    productCost,
    deliveryCharge,
    courierActual,
    packagingActual,
    feeActual,
  } = params;
  // Verified CM10042 example: 750 - 520 + 80 - 60 - 15 - 8 = 227
  return (
    subtotal -
    discount -
    productCost +
    deliveryCharge -
    courierActual -
    packagingActual -
    feeActual
  );
}

export function calculateProductMargin(price: number, costPrice: number) {
  const profit = price - costPrice;
  const marginPct = price > 0 ? Math.round((profit / price) * 100) : 0;
  return { profit, marginPct };
}

export function calculateStockVelocity(params: {
  stock: number;
  soldLast30Days: number;
  leadTimeDays?: number;
  safetyStockDays?: number;
}) {
  const lead = params.leadTimeDays ?? 10;
  const safety = params.safetyStockDays ?? 7;
  const dailyRate = params.soldLast30Days / 30;
  const daysLeft = dailyRate > 0 ? Math.floor(params.stock / dailyRate) : 999;
  const targetStock = Math.ceil(dailyRate * (lead + safety));
  const reorderQty = Math.max(0, targetStock - params.stock);
  return { dailyRate, daysLeft, reorderQty, isDead: params.soldLast30Days <= 3 };
}

export function getFraudVerdict(successPct: number) {
  if (successPct >= 80) return { tier: "SAFE", label: "নিরাপদ (Safe)", color: "#166534" };
  if (successPct >= 50) return { tier: "CAUTION", label: "সাবধান (Caution)", color: "#B45309" };
  return { tier: "RISKY", label: "ঝুঁকিপূর্ণ (Risky)", color: "#B91C1C" };
}

export const BANGLA_SMS_TEMPLATES = {
  newOrder:
    "{store}: {name}, আপনার অর্ডার {order_no} গ্রহণ করা হয়েছে। মোট {total}। কিছুক্ষণের মধ্যে কল করে নিশ্চিত করা হবে।",
  confirmed:
    "{store}: আপনার অর্ডার {order_no} নিশ্চিত হয়েছে। মোট {total}।",
  shipped:
    "{store}: অর্ডার {order_no} {courier}-এ পাঠানো হয়েছে। ট্র্যাকিং: {tracking}।",
  delivered:
    "{store}: অর্ডার {order_no} ডেলিভারি সম্পন্ন হয়েছে। কোনো প্রশ্ন থাকলে কল করুন।",
} as const;

export function renderSmsTemplate(
  templateKey: keyof typeof BANGLA_SMS_TEMPLATES,
  vars: Record<string, string | number>
): string {
  let msg: string = BANGLA_SMS_TEMPLATES[templateKey];
  for (const [key, val] of Object.entries(vars)) {
    msg = msg.replaceAll(`{${key}}`, String(val));
  }
  return msg;
}
