import crypto from "crypto";

export function computeFreeDeliveryRemaining(subtotal: number, threshold = 1500) {
  return Math.max(0, threshold - subtotal);
}

export function computePartialAdvance(opts: {
  subtotal: number;
  deliveryCharge: number;
  outsideDhaka: boolean;
  fraudTier: "SAFE" | "CAUTION" | "RISKY";
  minOrderForAdvance?: number;
}) {
  const minOrd = opts.minOrderForAdvance ?? 2500;
  const required =
    opts.subtotal >= minOrd || (opts.outsideDhaka && opts.fraudTier !== "SAFE");
  const advancePaid = required ? opts.deliveryCharge : 0;
  const grandTotal = opts.subtotal + opts.deliveryCharge;
  return {
    advanceRequired: required,
    advancePaid,
    codDue: grandTotal - advancePaid,
  };
}

export function guardCouponStacking(hasBundleDiscount: boolean, allowStack = false) {
  return hasBundleDiscount && !allowStack ? false : true;
}

export function sha256Normalize(value: string) {
  return crypto.createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

export function formatBdPhoneForMeta(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("880") ? digits : "88" + digits.replace(/^0/, "0");
}
