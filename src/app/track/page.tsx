"use client";
import { useState } from "react";

export default function TrackPage() {
  const [orderNo, setOrderNo] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<any>(null);
  const [err, setErr] = useState("");

  const handleTrack = async () => {
    setErr(""); setOrder(null);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: orderNo, phoneLast4: phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Tracking failed");
      setOrder(data);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <main style={{ maxWidth: 600, margin: "32px auto", padding: 24, background: "#fff", border: "1px solid #E2E0DA", borderRadius: 20 }}>
      <h2>Track your order — Nahid Shopping Bd</h2>
      <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
        <input value={orderNo} onChange={(e) => setOrderNo(e.target.value)} placeholder="Order number (NS-XXXXXXXX)" style={{ height: 42, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E0DA" }} />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile (01XXXXXXXXX)" style={{ height: 42, padding: "0 12px", borderRadius: 10, border: "1px solid #E2E0DA" }} />
        <button onClick={handleTrack} style={{ height: 42, borderRadius: 10, border: 0, background: "#1C1917", color: "#fff", fontWeight: 700, cursor: "pointer" }}>Track</button>
      </div>
      {err && <p style={{ color: "#B91C1C", fontSize: 13 }}>{err}</p>}
      {order && (
        <div style={{ marginTop: 16, padding: 14, background: "#FAF9F6", border: "1px solid #E2E0DA", borderRadius: 12, fontSize: 13 }}>
          <div><b>{order.orderNo}</b> — Status: <b>{order.status}</b></div>
          <div>Mobile: {order.maskedPhone}</div>
          <div>Last update: {new Date(order.updatedAt).toLocaleString("bn-BD")}</div>
        </div>
      )}
    </main>
  );
}
