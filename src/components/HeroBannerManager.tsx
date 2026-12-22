"use client";
import { useEffect, useState } from "react";
import type { HeroBanner } from "@/components/HeroAutoSlider";

const CATEGORIES = [
  { slug: "all", name: "সব পণ্য" },
  { slug: "baby-care", name: "Baby Care" },
  { slug: "baby-gear", name: "Baby Gear" },
  { slug: "mom-maternity", name: "Mom & Maternity" },
  { slug: "lifestyle", name: "Lifestyle" },
  { slug: "home-decor", name: "Home Decor" },
  { slug: "home-essentials", name: "Home Essentials" },
  { slug: "combo-deals", name: "Combo Deals" },
  { slug: "gadgets", name: "Gadgets" },
  { slug: "offers", name: "Offers" },
];

export function HeroBannerManager({ products }: { products: any[] }) {
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState("");
  const [badge, setBadge] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [ctaText, setCtaText] = useState("সব পণ্য দেখুন");
  const [imageUrl, setImageUrl] = useState("");
  const [mobileImageUrl, setMobileImageUrl] = useState("");
  const [targetType, setTargetType] = useState<"Product" | "Category" | "Custom Link">("Category");
  const [targetValue, setTargetValue] = useState("all");
  const [sortOrder, setSortOrder] = useState(1);

  const load = async () => {
    const res = await fetch("/api/banners");
    const data = await res.json();
    if (res.ok && Array.isArray(data.banners)) {
      setBanners(data.banners);
      setSortOrder(data.banners.length + 1);
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const uploadImage = async (file: File, isMobile = false) => {
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ছবি আপলোড হয়নি");
      const url = data.url || data.publicUrl || "";
      if (isMobile) setMobileImageUrl(url);
      else setImageUrl(url);
      setMsg(isMobile ? "মোবাইল ছবি আপলোড হয়েছে।" : "ডেস্কটপ ছবি আপলোড হয়েছে।");
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          badge: badge || null,
          subtitle: subtitle || null,
          ctaText: ctaText || null,
          imageUrl,
          mobileImageUrl: mobileImageUrl || null,
          targetType,
          targetValue: targetValue || null,
          sortOrder: Number(sortOrder) || 1,
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ব্যানার সেভ হয়নি");
      setTitle("");
      setBadge("");
      setSubtitle("");
      setImageUrl("");
      setMobileImageUrl("");
      setMsg("নতুন ব্যানার যোগ হয়েছে।");
      await load();
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const patchBanner = async (id: string, payload: Record<string, any>) => {
    const res = await fetch("/api/banners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "আপডেট হয়নি");
      return;
    }
    await load();
  };

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= banners.length) return;
    const a = banners[idx];
    const b = banners[swapIdx];
    await Promise.all([
      patchBanner(a.id, { sortOrder: b.sortOrder === a.sortOrder ? swapIdx + 1 : b.sortOrder }),
      patchBanner(b.id, { sortOrder: a.sortOrder }),
    ]);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`"${name}" ব্যানারটি মুছে ফেলবেন?`)) return;
    const res = await fetch(`/api/banners?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setMsg("ব্যানার মুছে ফেলা হয়েছে।");
      await load();
    } else {
      setMsg("ব্যানার মুছতে সমস্যা হয়েছে।");
    }
  };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <form
        onSubmit={handleCreate}
        style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: 12, padding: 16, display: "grid", gap: 10 }}
      >
        <div style={{ fontSize: 15, fontWeight: 700 }}>নতুন হিরো ব্যানার যোগ করুন</div>
        <div style={{ fontSize: 11, color: "#57534E" }}>
          রিকমেন্ডেড সাইজ: ডেস্কটপ 16:9 (1280×720), ≤2MB WebP/JPEG/PNG।
        </div>
        {msg && <div style={{ fontSize: 12, padding: 8, background: "#FEF3C7", borderRadius: 8 }}>{msg}</div>}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="শিরোনাম (যেমন: শীতের নতুন কালেকশন)" required style={{ padding: 9, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 13 }} />
          <input value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="ব্যাজ (ঐচ্ছিক, যেমন: নতুন)" style={{ padding: 9, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 13 }} />
          <input value={ctaText} onChange={(e) => setCtaText(e.target.value)} placeholder="বাটনের লেখা" style={{ padding: 9, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 13 }} />
          <input type="number" min={1} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} placeholder="ক্রম (sortOrder)" style={{ padding: 9, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 13 }} />
        </div>

        <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="সাবটাইটেল (ঐচ্ছিক)" style={{ padding: 9, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 13 }} />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
          <div>
            <label style={{ fontSize: 11, display: "block", marginBottom: 4 }}>ডেস্কটপ ছবি (আবশ্যিক)</label>
            <input type="file" accept="image/webp,image/jpeg,image/png" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], false)} />
            <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="অথবা https:// বা / পাথ দিন" required style={{ width: "100%", marginTop: 6, padding: 8, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 12 }} />
          </div>
          <div>
            <label style={{ fontSize: 11, display: "block", marginBottom: 4 }}>মোবাইল ছবি (ঐচ্ছিক)</label>
            <input type="file" accept="image/webp,image/jpeg,image/png" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], true)} />
            <input value={mobileImageUrl} onChange={(e) => setMobileImageUrl(e.target.value)} placeholder="ঐচ্ছিক https:// বা / পাথ" style={{ width: "100%", marginTop: 6, padding: 8, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 12 }} />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          <select value={targetType} onChange={(e) => { setTargetType(e.target.value as any); setTargetValue(""); }} style={{ padding: 9, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 13 }}>
            <option value="Category">Category</option>
            <option value="Product">Product</option>
            <option value="Custom Link">Custom Link</option>
          </select>

          {targetType === "Category" && (
            <select value={targetValue} onChange={(e) => setTargetValue(e.target.value)} style={{ padding: 9, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 13 }}>
              {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          )}
          {targetType === "Product" && (
            <select value={targetValue} onChange={(e) => setTargetValue(e.target.value)} style={{ padding: 9, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 13 }}>
              <option value="">পণ্য সিলেক্ট করুন</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
          {targetType === "Custom Link" && (
            <input value={targetValue} onChange={(e) => setTargetValue(e.target.value)} placeholder="/lp/offer-slug বা https://..." style={{ padding: 9, border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 13 }} />
          )}
        </div>

        <button disabled={busy} type="submit" style={{ justifySelf: "start", padding: "9px 18px", background: "#1D4ED8", color: "#fff", border: 0, borderRadius: 8, fontWeight: 700, fontSize: 13 }}>
          {busy ? "যাচাই হচ্ছে..." : "ব্যানার সেভ করুন"}
        </button>
      </form>

      <div style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: 12, padding: 14, overflowX: "auto" }}>
        <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #E2E0DA" }}>
              <th style={{ padding: 8 }}>ক্রম</th>
              <th>ছবি</th>
              <th>শিরোনাম</th>
              <th>টার্গেট</th>
              <th>অবস্থা</th>
              <th>অ্যাকশন</th>
            </tr>
          </thead>
          <tbody>
            {banners.map((b, i) => (
              <tr key={b.id} style={{ borderBottom: "1px solid #F1EFEA" }}>
                <td style={{ padding: 8, whiteSpace: "nowrap" }}>
                  <button type="button" onClick={() => moveOrder(i, -1)} disabled={i === 0} style={{ marginRight: 4 }}>↑</button>
                  <button type="button" onClick={() => moveOrder(i, 1)} disabled={i === banners.length - 1} style={{ marginRight: 6 }}>↓</button>
                  <input
                    type="number"
                    min={1}
                    defaultValue={b.sortOrder}
                    onBlur={(e) => patchBanner(b.id, { sortOrder: Number(e.target.value) || 1 })}
                    style={{ width: 48, padding: "2px 4px", border: "1px solid #E2E0DA", borderRadius: 6 }}
                  />
                </td>
                <td>
                  {b.imageUrl && <img src={b.imageUrl} alt={b.title} style={{ width: 72, height: 40, objectFit: "cover", borderRadius: 6 }} />}
                </td>
                <td style={{ fontWeight: 600 }}>{b.title}</td>
                <td>{b.targetType}: {b.targetValue || "-"}</td>
                <td>
                  <button
                    type="button"
                    onClick={() => patchBanner(b.id, { active: !b.active })}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 99,
                      border: 0,
                      fontWeight: 600,
                      background: b.active ? "#DCFCE7" : "#F1F5F9",
                      color: b.active ? "#166534" : "#475569",
                    }}
                  >
                    {b.active ? "On" : "Off"}
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    onClick={() => handleDelete(b.id, b.title)}
                    style={{ padding: "4px 8px", background: "#FEE2E2", color: "#B91C1C", border: 0, borderRadius: 6, fontWeight: 700 }}
                  >
                    মুছুন
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
