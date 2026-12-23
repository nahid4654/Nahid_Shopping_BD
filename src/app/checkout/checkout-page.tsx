"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { NahidApi } from "@/lib/api-client";

export default function CheckoutPage() {
  const [cart, setCart] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState<"INSIDE_DHAKA" | "OUTSIDE_DHAKA">("INSIDE_DHAKA");
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [msg, setMsg] = useState("");
  const [orderDone, setOrderDone] = useState<any>(null);

  const [token, setToken] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

  // Cloudflare Turnstile: the order API rejects orders without this token
  useEffect(() => {
    if (!siteKey) return;
    const render = () => {
      const turnstile = (window as any).turnstile;
      if (!turnstile || !boxRef.current || widgetId.current !== null) return;
      widgetId.current = turnstile.render(boxRef.current, {
        sitekey: siteKey,
        callback: (t: string) => setToken(t),
        "expired-callback": () => setToken(""),
        "error-callback": () => setToken(""),
      });
    };
    if ((window as any).turnstile) return render();
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
  }, [siteKey]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nsbd_cart");
      if (saved) setCart(JSON.parse(saved));
    } catch {}
  }, []);

  const subtotal = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);
  const delivery = area === "INSIDE_DHAKA" ? 80 : 130;
  const total = Math.max(0, subtotal - discount + delivery);

  // Auto-save Incomplete Order when phone reaches 11 digits
  const onPhoneChange = async (val: string) => {
    setPhone(val);
    if (val.trim().length >= 11 && cart.length > 0) {
      try {
        await NahidApi.saveIncomplete({ name, phone: val.trim(), address, itemsJson: cart, cartTotal: subtotal });
      } catch {}
    }
  };

  const applyCoupon = async () => {
    try {
      const res = await NahidApi.validateCoupon(coupon, subtotal);
      setDiscount(res.discount);
      setMsg(`কুপন প্রয়োগ হয়েছে: -৳${res.discount}`);
    } catch (e: any) {
      setDiscount(0);
      setMsg(e.message);
    }
  };

  const submitOrder = async () => {
    setMsg("");
    if (!token) {
      setMsg("ভেরিফিকেশন শেষ হওয়া পর্যন্ত একটু অপেক্ষা করুন।");
      return;
    }
    try {
      const res = await NahidApi.createOrder({
        turnstileToken: token,
        customerName: name,
        phone,
        address,
        deliveryArea: area,
        couponCode: coupon || undefined,
        items: cart.map((c) => ({ productId: c.productId, name: c.name, unitPrice: c.unitPrice, unitCost: c.unitCost, qty: c.qty })),
      });
      setOrderDone(res.order);
      localStorage.removeItem("nsbd_cart");
    } catch (e: any) {
      setMsg(e.message);
      // A token works only once, so get a new one before retrying
      setToken("");
      (window as any).turnstile?.reset(widgetId.current);
    }
  };

  if (orderDone) {
    return (
      <main style={{ maxWidth: 560, margin: "40px auto", padding: 24, background: "#fff", border: "1px solid #E2E0DA", borderRadius: 20, textAlign: "center" }}>
        <h2>অর্ডার গ্রহণ করা হয়েছে</h2>
        <p>অর্ডার নম্বর: <b>{orderDone.orderNo}</b> · মোট: <b>৳{orderDone.totalAmount}</b></p>
        <Link href="/track" style={{ display: "inline-block", marginTop: 12, padding: "10px 20px", borderRadius: 10, background: "#1C1917", color: "#fff", textDecoration: "none" }}>
          অর্ডার ট্র্যাক করুন
        </Link>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 720, margin: "24px auto", padding: 20, background: "#fff", border: "1px solid #E2E0DA", borderRadius: 20 }}>
      <h2>One-Page COD Checkout — Nahid Shopping Bd</h2>
      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name *" style={{ height: 42, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E0DA" }} />
        <input value={phone} onChange={(e) => onPhoneChange(e.target.value)} placeholder="Mobile number (01XXXXXXXXX) *" style={{ height: 42, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E0DA" }} />
        <textarea value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full address *" rows={2} style={{ padding: 12, borderRadius: 10, border: "1px solid #E2E0DA" }} />
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={() => setArea("INSIDE_DHAKA")} style={{ flex: 1, padding: 12, borderRadius: 10, border: area === "INSIDE_DHAKA" ? "2px solid #1C1917" : "1px solid #E2E0DA", background: "#FAF9F6", cursor: "pointer" }}>Inside Dhaka (৳80)</button>
          <button onClick={() => setArea("OUTSIDE_DHAKA")} style={{ flex: 1, padding: 12, borderRadius: 10, border: area === "OUTSIDE_DHAKA" ? "2px solid #1C1917" : "1px solid #E2E0DA", background: "#FAF9F6", cursor: "pointer" }}>Outside Dhaka (৳130)</button>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Coupon code (EID20)" style={{ flex: 1, height: 38, padding: "0 12px", borderRadius: 8, border: "1px solid #E2E0DA" }} />
          <button onClick={applyCoupon} style={{ padding: "0 16px", borderRadius: 8, border: 0, background: "#1C1917", color: "#fff", cursor: "pointer" }}>Apply</button>
        </div>
        {msg && <div style={{ fontSize: 13, color: "#B45309" }}>{msg}</div>}
        <div style={{ borderTop: "1px solid #E2E0DA", paddingTop: 12, fontSize: 14 }}>
          Subtotal: ৳{subtotal} · Discount: -৳{discount} · Delivery: ৳{delivery} · <b>Total: ৳{total}</b>
        </div>
        <div ref={boxRef} />
        <button onClick={submitOrder} style={{ height: 46, borderRadius: 12, border: 0, background: "#1C1917", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
          Confirm order · ৳{total}
        </button>
      </div>
    </main>
  );
}
