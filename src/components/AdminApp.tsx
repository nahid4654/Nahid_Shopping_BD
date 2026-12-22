"use client";
import { useEffect, useState } from "react";
import { NahidApi } from "@/lib/api-client";
import { HeroBannerManager } from "@/components/HeroBannerManager";

export default function AdminApp() {
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("admin@nahidshoppingbd.com");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState<"orders" | "products" | "banners" | "pl" | "expenses" | "reviews">("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [prodCat, setProdCat] = useState("all");
  const [prodSearch, setProdSearch] = useState("");
  const [pl, setPl] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  const loadTab = async (t: typeof tab) => {
    setTab(t); setMsg("");
    try {
      if (t === "orders") setOrders((await NahidApi.getOrders()).orders);
      if (t === "products") {
        setProducts((await NahidApi.getProducts()).products);
        setSelectedIds([]);
      }
      if (t === "pl") setPl(await NahidApi.getPL("month"));
      if (t === "expenses") setExpenses((await NahidApi.getExpenses()).expenses);
      if (t === "reviews") setReviews((await NahidApi.getReviews()).reviews);
      if (t === "banners" && products.length === 0) setProducts((await NahidApi.getProducts()).products);
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  useEffect(() => {
    if (user) loadTab("orders");
  }, [user]);

  const handleLogin = async () => {
    setMsg("");
    try {
      const res = await NahidApi.login(email, password);
      setUser(res.user);
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`"${name}" পণ্যটি মুছে ফেলবেন?`)) return;
    try {
      await NahidApi.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      setMsg("পণ্যটি মুছে ফেলা হয়েছে।");
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`সিলেক্ট করা ${selectedIds.length}টি পণ্য মুছে ফেলবেন?`)) return;
    try {
      const res = await NahidApi.bulkDeleteProducts(selectedIds);
      setProducts((prev) => prev.filter((p) => !selectedIds.includes(p.id)));
      setSelectedIds([]);
      setMsg(`${res.deletedCount}টি পণ্য মুছে ফেলা হয়েছে।`);
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const handleDeleteAllSample = async () => {
    if (!confirm("সব ডেমো/নমুনা পণ্য একসাথে মুছে ফেলবেন?")) return;
    try {
      const res = await NahidApi.deleteAllSampleProducts();
      await loadTab("products");
      setMsg(`${res.deletedCount}টি ডেমো পণ্য মুছে ফেলা হয়েছে।`);
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchCat = prodCat === "all" || p.category?.slug === prodCat;
    const q = prodSearch.trim().toLowerCase();
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  if (!user) {
    return (
      <main style={{ maxWidth: 400, margin: "60px auto", padding: 24, background: "#fff", border: "1px solid #E2E0DA", borderRadius: 16 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>Nahid Shopping Bd Admin</h1>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" style={{ width: "100%", padding: 10, border: "1px solid #E2E0DA", borderRadius: 8, marginBottom: 8 }} />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" style={{ width: "100%", padding: 10, border: "1px solid #E2E0DA", borderRadius: 8, marginBottom: 12 }} />
        {msg && <p style={{ color: "#BE123C", fontSize: 12, marginBottom: 8 }}>{msg}</p>}
        <button onClick={handleLogin} style={{ width: "100%", padding: 10, background: "#1D4ED8", color: "#fff", border: 0, borderRadius: 8, fontWeight: 700 }}>Login</button>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1120, margin: "0 auto", padding: 16 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>Admin Panel ({user.role})</h1>
          <p style={{ fontSize: 12, color: "#666" }}>{user.email}</p>
        </div>
        <button onClick={async () => { await NahidApi.logout(); setUser(null); }} style={{ padding: "8px 12px", border: "1px solid #E2E0DA", borderRadius: 8, background: "#fff" }}>Logout</button>
      </header>

      <nav style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {(["orders", "products", ...(user.role === "Administrator" || user.role === "Admin" ? (["banners"] as const) : []), "pl", "expenses", "reviews"] as const).map((t) => (
          <button key={t} onClick={() => loadTab(t)} style={{ padding: "8px 14px", borderRadius: 8, border: 0, background: tab === t ? "#1D4ED8" : "#fff", color: tab === t ? "#fff" : "#111", fontWeight: 600 }}>
            {t === "orders" ? "অর্ডার" : t === "products" ? "পণ্য" : t === "banners" ? "Hero Banners" : t === "pl" ? "Profit & Loss" : t === "expenses" ? "খরচ" : "রিভিউ"}
          </button>
        ))}
      </nav>

      {msg && <div style={{ padding: 10, background: "#FEF3C7", borderRadius: 8, marginBottom: 12, fontSize: 12 }}>{msg}</div>}

      {tab === "orders" && (
        <div style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: 12, padding: 12, overflowX: "auto" }}>
          <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
            <thead><tr style={{ textAlign: "left", borderBottom: "1px solid #E2E0DA" }}><th>Order</th><th>Customer</th><th>Phone</th><th>Total</th><th>Status</th><th>Steadfast</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} style={{ borderBottom: "1px solid #F1EFEA" }}>
                  <td style={{ padding: 8, fontFamily: "monospace" }}>{o.orderNo}</td>
                  <td>{o.customerName}</td>
                  <td style={{ fontFamily: "monospace" }}>{o.phone}</td>
                  <td style={{ fontFamily: "monospace", fontWeight: 700 }}>৳{o.total}</td>
                  <td>{o.status}</td>
                  <td>
                    <button onClick={async () => { await NahidApi.bookSteadfast(o.id); loadTab("orders"); }} style={{ padding: "4px 8px", background: "#166534", color: "#fff", border: 0, borderRadius: 6, fontSize: 11 }}>Book</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "products" && (
        <div style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: 12, padding: 14 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
            <input value={prodSearch} onChange={(e) => setProdSearch(e.target.value)} placeholder="পণ্য বা SKU খুঁজুন..." style={{ padding: "7px 10px", border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 12, minWidth: 200 }} />
            <select value={prodCat} onChange={(e) => setProdCat(e.target.value)} style={{ padding: "7px 10px", border: "1px solid #E2E0DA", borderRadius: 8, fontSize: 12 }}>
              <option value="all">সব ক্যাটাগরি ({products.length})</option>
              <option value="baby-care">Baby Care</option>
              <option value="baby-gear">Baby Gear</option>
              <option value="mom-maternity">Mom & Maternity</option>
              <option value="lifestyle">Lifestyle</option>
              <option value="home-decor">Home Decor</option>
              <option value="home-essentials">Home Essentials</option>
              <option value="combo-deals">Combo Deals</option>
              <option value="gadgets">Gadgets</option>
              <option value="offers">Offers</option>
            </select>
            {selectedIds.length > 0 && (
              <button onClick={handleBulkDelete} style={{ padding: "7px 12px", background: "#BE123C", color: "#fff", border: 0, borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
                সিলেক্ট করা {selectedIds.length}টি মুছুন
              </button>
            )}
            <button onClick={handleDeleteAllSample} style={{ padding: "7px 12px", background: "#FEF2F2", color: "#BE123C", border: "1px solid #FECDD3", borderRadius: 8, fontSize: 12, fontWeight: 700, marginLeft: "auto" }}>
              সব ডেমো পণ্য মুছুন
            </button>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "1px solid #E2E0DA" }}>
                  <th style={{ padding: 6 }}>
                    <input
                      type="checkbox"
                      checked={filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p.id))}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedIds(filteredProducts.map((p) => p.id));
                        else setSelectedIds([]);
                      }}
                    />
                  </th>
                  <th>SKU</th><th>পণ্য</th><th>ক্যাটাগরি</th><th>দাম</th><th>স্টক</th><th>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => (
                  <tr key={p.id} style={{ borderBottom: "1px solid #F1EFEA" }}>
                    <td style={{ padding: 6 }}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id)))
                        }
                      />
                    </td>
                    <td style={{ fontFamily: "monospace" }}>{p.sku}</td>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td>{p.category?.name || "-"}</td>
                    <td style={{ fontFamily: "monospace", fontWeight: 700 }}>৳{p.price}</td>
                    <td style={{ fontFamily: "monospace" }}>{p.stock}</td>
                    <td>
                      <button onClick={() => handleDeleteProduct(p.id, p.name)} style={{ padding: "4px 8px", background: "#FEE2E2", color: "#B91C1C", border: 0, borderRadius: 6, fontSize: 11, fontWeight: 700 }}>
                        মুছুন
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "banners" && (user.role === "Administrator" || user.role === "Admin") && (
        <HeroBannerManager products={products} />
      )}

      {tab === "pl" && pl && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
          {Object.entries(pl.waterfall).map(([k, v]: any) => (
            <div key={k} style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 11, color: "#666" }}>{k}</div>
              <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "monospace" }}>৳{v}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "expenses" && (
        <div style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: 12, padding: 14 }}>
          {expenses.map((ex) => (
            <div key={ex.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #F1EFEA", fontSize: 13 }}>
              <span>{ex.category} — {ex.note}</span>
              <strong>৳{ex.amount}</strong>
            </div>
          ))}
        </div>
      )}

      {tab === "reviews" && (
        <div style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: 12, padding: 14 }}>
          {reviews.map((r) => (
            <div key={r.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #F1EFEA", fontSize: 13 }}>
              <span>{r.authorName} ({r.rating}★): {r.comment}</span>
              <span style={{ fontSize: 11, color: "#1D4ED8" }}>{r.status}</span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
