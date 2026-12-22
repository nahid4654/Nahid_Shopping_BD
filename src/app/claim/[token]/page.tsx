"use client";
import { useState, use } from "react";

export default function ClaimQrPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [res, setRes] = useState<any>(null);
  const [err, setErr] = useState("");

  const submit = async () => {
    setErr("");
    const r = await fetch("/api/qr/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, name, phone }),
    });
    const d = await r.json();
    if (!r.ok) {
      setErr(d.error === "ALREADY_CLAIMED" ? "Already claimed — এই QR কোডটি আগেই ব্যবহার হয়েছে।" : d.error);
      return;
    }
    setRes(d);
  };

  return (
    <main style={{ maxWidth: 420, margin: "40px auto", padding: 20, background: "#fff", borderRadius: 20, border: "1px solid #E2E0DA" }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Nahid Shopping Bd</h1>
      <p style={{ fontSize: 12, color: "#666", marginBottom: 16 }}>Parcel QR &amp; Loyalty Stamp ({token})</p>
      {!res ? (
        <div style={{ display: "grid", gap: 10 }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="আপনার নাম" style={{ padding: 10, borderRadius: 8, border: "1px solid #E2E0DA" }} />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="ফোন নম্বর (01XXXXXXXXX)" style={{ padding: 10, borderRadius: 8, border: "1px solid #E2E0DA" }} />
          {err && <div style={{ color: "#BE123C", fontSize: 12, fontWeight: 600 }}>{err}</div>}
          <button onClick={submit} style={{ padding: 12, borderRadius: 10, border: 0, background: "#166534", color: "#fff", fontWeight: 700 }}>কুপন ও স্ট্যাম্প ক্লেইম করুন</button>
        </div>
      ) : (
        <div style={{ textAlign: "center", display: "grid", gap: 12 }}>
          <div style={{ padding: 16, borderRadius: 12, background: "#ECFDF5", border: "1px solid #A7F3D0" }}>
            <div style={{ fontSize: 13, color: "#065F46" }}>{res.giftUnlocked ? "৫টি অর্ডার পূর্ণ হয়েছে। ফ্রি গিফট চালু আছে।" : "আপনার কুপন কোড"}</div>
            <div style={{ fontSize: 24, fontWeight: 800, fontFamily: "monospace", marginTop: 4 }}>{res.couponCode}</div>
            <div style={{ fontSize: 12, color: "#047857", marginTop: 4 }}>Stamps: {res.stamps}/5</div>
          </div>
          <a href={`https://wa.me/8801338225311?text=${encodeURIComponent("I want to order again with coupon " + res.couponCode)}`} style={{ padding: 12, borderRadius: 10, background: "#16A34A", color: "#fff", fontWeight: 700, textDecoration: "none" }}>
            Order again on WhatsApp
          </a>
          <a href="/" style={{ padding: 12, borderRadius: 10, background: "#1C1917", color: "#fff", fontWeight: 700, textDecoration: "none" }}>
            Shop again
          </a>
        </div>
      )}
    </main>
  );
}
