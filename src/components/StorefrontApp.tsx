"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { NahidApi } from "@/lib/api-client";
import { HeroAutoSlider } from "@/components/HeroAutoSlider";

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
  { slug: "offers", name: "Offers", isOffer: true },
];

export default function StorefrontApp({ initialProducts }: { initialProducts: any[] }) {
  const [products, setProducts] = useState<any[]>(initialProducts);
  const [activeCat, setActiveCat] = useState("all");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[] | null>(null);
  const [cart, setCart] = useState<any[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nsbd_cart");
      if (saved) setCart(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("nsbd_cart", JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    const q = query.trim();
    if (!q) { setSearchResults(null); return; }
    const t = setTimeout(async () => {
      try {
        const res = await NahidApi.searchBanglish(q);
        setSearchResults(res.results);
      } catch {
        setSearchResults([]);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const addToCart = (p: any) => {
    setCart((prev) => {
      const found = prev.find((i) => i.productId === p.id);
      if (found) return prev.map((i) => (i.productId === p.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { productId: p.id, name: p.name, unitPrice: p.price, qty: 1, image: p.images?.[0] || "" }];
    });
    setDrawerOpen(true);
  };

  const filtered = products.filter((p) => {
    if (activeCat === "all") return true;
    if (activeCat === "offers") return (p.compareAtPrice || 0) > p.price;
    return p.category?.slug === activeCat;
  });

  const subtotal = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);

  return (
    <div style={{ minHeight: "100vh", background: "#FAF9F6", color: "#1C1917" }}>
      <div style={{ background: "#1C1917", color: "#FEF3C7", fontSize: 12, padding: "8px 16px", textAlign: "center" }}>
        সারা দেশে ক্যাশ অন ডেলিভারি · অর্ডার করতে কল করুন 01338225311
      </div>

      <header style={{ background: "#fff", borderBottom: "1px solid #E2E0DA", position: "sticky", top: 0, zIndex: 30 }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "12px 16px", display: "flex", alignItems: "center", gap: 16 }}>
          <Link href="/" style={{ fontWeight: 700, fontSize: 18, color: "#1C1917", textDecoration: "none" }}>
            Nahid Shopping Bd
          </Link>
          <div style={{ flex: 1, position: "relative" }}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="পণ্য খুঁজুন — যেমন: ghori, balis, brush"
              style={{ width: "100%", height: 40, padding: "0 14px", borderRadius: 10, border: "1px solid #E2E0DA", background: "#FAF9F6" }}
            />
            {searchResults && (
              <div style={{ position: "absolute", top: 44, left: 0, right: 0, background: "#fff", border: "1px solid #E2E0DA", borderRadius: 12, boxShadow: "0 10px 30px rgba(0,0,0,0.08)", zIndex: 40, padding: 8 }}>
                {searchResults.length === 0 ? (
                  <div style={{ fontSize: 12, padding: 8, color: "#78716C" }}>কোনো পণ্য পাওয়া যায়নি (লগে সংরক্ষিত হয়েছে)</div>
                ) : searchResults.map((r) => (
                  <button key={r.id} onClick={() => { addToCart(r); setQuery(""); }} style={{ display: "flex", justifyContent: "space-between", width: "100%", padding: 8, border: 0, background: "transparent", cursor: "pointer", textAlign: "left" }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{r.name}</span>
                    <span style={{ fontSize: 13, fontWeight: 700 }}>৳{r.price}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Link href="/track" style={{ fontSize: 13, color: "#44403C", textDecoration: "none" }}>Track order</Link>
          <Link href="/admin" style={{ fontSize: 13, color: "#1D4ED8", textDecoration: "none" }}>Admin</Link>
          <button onClick={() => setDrawerOpen(true)} style={{ padding: "8px 14px", borderRadius: 10, border: "1px solid #E2E0DA", background: "#fff", fontWeight: 600, cursor: "pointer" }}>
            Cart ({cart.reduce((s, c) => s + c.qty, 0)})
          </button>
        </div>

        <nav style={{ borderTop: "1px solid #E2E0DA", overflowX: "auto", whiteSpace: "nowrap" }}>
          <div style={{ maxWidth: 1200, margin: "0 auto", padding: "6px 16px", display: "flex", gap: 8 }}>
            {CATEGORIES.map((c) => (
              <button
                key={c.slug}
                onClick={() => setActiveCat(c.slug)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: 0,
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: activeCat === c.slug || c.isOffer ? 700 : 500,
                  background: activeCat === c.slug ? "#B45309" : c.isOffer ? "#FFE4E6" : "transparent",
                  color: activeCat === c.slug ? "#fff" : c.isOffer ? "#BE123C" : "#44403C",
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <div style={{ maxWidth: 1200, margin: "16px auto 0", padding: "0 16px" }}>
        <HeroAutoSlider onSelectCategory={(slug) => setActiveCat(slug)} />
      </div>


      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
          {filtered.map((p) => (
            <div key={p.id} style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: 16, padding: 14, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 10 }}>
              <div>
                <div style={{ fontSize: 11, color: "#78716C", fontFamily: "monospace" }}>{p.sku}</div>
                <h3 style={{ fontSize: 14, fontWeight: 600, margin: "4px 0" }}>{p.name}</h3>
                <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>৳{p.price}</span>
                  {(p.compareAtPrice || 0) > p.price && (
                    <span style={{ fontSize: 12, color: "#A8A29E", textDecoration: "line-through" }}>৳{p.compareAtPrice}</span>
                  )}
                </div>
              </div>
              <button onClick={() => addToCart(p)} style={{ width: "100%", height: 36, borderRadius: 8, border: 0, background: "#1C1917", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                Add to cart
              </button>
            </div>
          ))}
        </div>
      </main>

      {drawerOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 50, display: "flex", justifyContent: "flex-end" }} onClick={() => setDrawerOpen(false)}>
          <div style={{ width: 360, maxWidth: "100%", background: "#fff", height: "100%", padding: 20, display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 12, borderBottom: "1px solid #E2E0DA" }}>
              <h3 style={{ margin: 0 }}>Your cart ({cart.reduce((s, c) => s + c.qty, 0)})</h3>
              <button onClick={() => setDrawerOpen(false)} style={{ border: 0, background: "transparent", fontSize: 18, cursor: "pointer" }}>×</button>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "12px 0" }}>
              {cart.map((c) => (
                <div key={c.productId} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #F5F5F4", fontSize: 13 }}>
                  <span>{c.name} × {c.qty}</span>
                  <b>৳{c.unitPrice * c.qty}</b>
                </div>
              ))}
            </div>
            <div style={{ borderTop: "1px solid #E2E0DA", paddingTop: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginBottom: 12 }}>
                <span>Subtotal</span>
                <span>৳{subtotal}</span>
              </div>
              <Link href="/checkout" style={{ display: "block", textAlign: "center", padding: "12px", borderRadius: 10, background: "#1C1917", color: "#fff", textDecoration: "none", fontWeight: 700 }}>
                Checkout →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
