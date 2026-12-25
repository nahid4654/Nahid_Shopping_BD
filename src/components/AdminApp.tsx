"use client";
import { type ReactNode, useEffect, useState } from "react";
import { NahidApi } from "@/lib/api-client";
import { HeroBannerManager } from "@/components/HeroBannerManager";

type TabId =
  | "dashboard"
  | "orders"
  | "customers"
  | "blocked"
  | "reviews"
  | "products"
  | "categories"
  | "stock"
  | "banners"
  | "coupons"
  | "pl"
  | "expenses"
  | "qr"
  | "features"
  | "staff"
  | "audit"
  | "settings"
  | "trash";

const MENU_GROUPS: Array<{ title: string; items: Array<{ id: TabId; label: string; adminOnly?: boolean }> }> = [
  { title: "প্রধান", items: [{ id: "dashboard", label: "ড্যাশবোর্ড" }] },
  {
    title: "বিক্রি ও অর্ডার",
    items: [
      { id: "orders", label: "অর্ডার" },
      { id: "customers", label: "কাস্টমার" },
      { id: "blocked", label: "ব্লকড নম্বর" },
      { id: "reviews", label: "রিভিউ" },
    ],
  },
  {
    title: "পণ্য ও স্টোর",
    items: [
      { id: "products", label: "পণ্য" },
      { id: "categories", label: "ক্যাটাগরি" },
      { id: "stock", label: "স্টক অ্যালার্ট" },
      { id: "banners", label: "Hero Banners", adminOnly: true },
      { id: "coupons", label: "কুপন" },
    ],
  },
  {
    title: "হিসাব ও লয়্যালটি",
    items: [
      { id: "pl", label: "Profit & Loss" },
      { id: "expenses", label: "খরচ" },
      { id: "qr", label: "Parcel QR" },
    ],
  },
  {
    title: "সিস্টেম ও সিকিউরিটি",
    items: [
      { id: "features", label: "ফিচার টগল" },
      { id: "staff", label: "স্টাফ ও Whitelist", adminOnly: true },
      { id: "audit", label: "সিকিউরিটি অডিট", adminOnly: true },
      { id: "settings", label: "সেটিংস", adminOnly: true },
      { id: "trash", label: "ট্র্যাশ" },
    ],
  },
];

async function apiJson(url: string, opts?: RequestInit) {
  const res = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    ...opts,
    headers: {
      ...(opts?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(opts?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export default function AdminApp({
  initialUser = null,
  dashboardSlot = null,
}: {
  initialUser?: any;
  dashboardSlot?: ReactNode;
}) {
  const [user, setUser] = useState<any>(initialUser);
  const [tab, setTab] = useState<TabId>("dashboard");
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [prodCat, setProdCat] = useState("all");
  const [prodSearch, setProdSearch] = useState("");
  const [pl, setPl] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [extraData, setExtraData] = useState<any>(null);
  const [liveStats, setLiveStats] = useState({ totalOrders: 0, pendingOrders: 0, totalSales: 0, netProfit: 0 });
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  // Add Product form state
  const [showAddProd, setShowAddProd] = useState(false);
  const [pName, setPName] = useState("");
  const [pSku, setPSku] = useState("");
  const [pPrice, setPPrice] = useState("");
  const [pCost, setPCost] = useState("");
  const [pStock, setPStock] = useState("10");
  const [pCatId, setPCatId] = useState("");
  const [pImgUrl, setPImgUrl] = useState("");
  const [pShortDesc, setPShortDesc] = useState("");

  // Forms for other sections
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [cpCode, setCpCode] = useState("");
  const [cpType, setCpType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [cpVal, setCpVal] = useState("");
  const [cpMin, setCpMin] = useState("0");
  const [cpMaxUses, setCpMaxUses] = useState("100");
  const [exCat, setExCat] = useState("Marketing");
  const [exAmt, setExAmt] = useState("");
  const [exNote, setExNote] = useState("");
  const [blkPhone, setBlkPhone] = useState("");
  const [blkReason, setBlkReason] = useState("");
  const [stEmail, setStEmail] = useState("");
  const [stName, setStName] = useState("");
  const [stRole, setStRole] = useState<"Admin" | "Moderator">("Moderator");
  const [settingsForm, setSettingsForm] = useState<any>({});
  const [showDemoChart, setShowDemoChart] = useState(false);

  const isAdmin = user?.role === "Administrator" || user?.role === "Admin";

  const loadLiveStats = async () => {
    try {
      const [ordRes, plRes] = await Promise.all([
        NahidApi.getOrders().catch(() => ({ orders: [] })),
        NahidApi.getPL("month").catch(() => null),
      ]);
      const list = ordRes?.orders || [];
      setOrders(list);
      const pendingOrders = list.filter((o: any) => o.status === "Pending").length;
      const totalSales = list.reduce((s: number, o: any) => s + Number(o.total || 0), 0);
      const netProfit = Number(plRes?.waterfall?.netProfit ?? plRes?.waterfall?.NetProfit ?? 0);
      setLiveStats({ totalOrders: list.length, pendingOrders, totalSales, netProfit });
    } catch {
      // ignore
    }
  };

  const loadTab = async (t: TabId) => {
    setTab(t);
    setMobileOpen(false);
    setMsg("");
    setExtraData(null);

    if (t === "dashboard") {
      await loadLiveStats();
      return;
    }

    setLoading(true);
    try {
      if (t === "orders") setOrders((await NahidApi.getOrders()).orders || []);
      else if (t === "products") {
        const [pRes, cRes] = await Promise.all([NahidApi.getProducts(), apiJson("/api/categories")]);
        setProducts(pRes.products || []);
        setCategories(cRes.categories || []);
        if (!pCatId && cRes.categories?.[0]?.id) setPCatId(cRes.categories[0].id);
        setSelectedIds([]);
      } else if (t === "banners") {
        if (products.length === 0) setProducts((await NahidApi.getProducts()).products || []);
      } else if (t === "pl") setPl(await NahidApi.getPL("month"));
      else if (t === "expenses") setExpenses((await NahidApi.getExpenses()).expenses || []);
      else if (t === "reviews") setReviews((await NahidApi.getReviews()).reviews || []);
      else if (t === "categories") {
        const cRes = await apiJson("/api/categories");
        setCategories(cRes.categories || []);
        setExtraData(cRes);
      } else if (t === "customers") setExtraData(await apiJson("/api/customers"));
      else if (t === "blocked") setExtraData(await apiJson("/api/blocked-numbers"));
      else if (t === "stock") setExtraData(await apiJson("/api/stock-alerts"));
      else if (t === "coupons") setExtraData(await apiJson("/api/coupons"));
      else if (t === "qr") setExtraData(await apiJson("/api/qr"));
      else if (t === "features") setExtraData(await apiJson("/api/features"));
      else if (t === "staff") setExtraData(await apiJson("/api/staff/whitelist"));
      else if (t === "audit") setExtraData(await apiJson("/api/security/audit"));
      else if (t === "settings") {
        const sRes = await apiJson("/api/settings");
        setExtraData(sRes);
        setSettingsForm(sRes.settings || {});
      } else if (t === "trash") setExtraData(await apiJson("/api/trash"));
    } catch (e: any) {
      setMsg(e.message || "ডেটা লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setUser(initialUser);
    if (initialUser) loadLiveStats();
  }, [initialUser]);

  const handleLogout = async () => {
    try {
      await NahidApi.logout();
    } finally {
      setUser(null);
      window.location.href = "/admin/login";
    }
  };

  const uploadProductPhoto = async (file: File) => {
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await apiJson("/api/upload", { method: "POST", body: fd });
      if (!data.url) throw new Error("ছবির পাবলিক লিংক পাওয়া যায়নি");
      setPImgUrl(data.url);
      setMsg("পণ্যের ছবি আপলোড হয়েছে।");
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await apiJson("/api/products", {
        method: "POST",
        body: JSON.stringify({
          name: pName,
          sku: pSku,
          price: Number(pPrice),
          costPrice: Number(pCost || 0),
          stock: Number(pStock || 0),
          categoryId: pCatId,
          shortDesc: pShortDesc || null,
          images: pImgUrl ? [pImgUrl] : [],
        }),
      });
      setPName(""); setPSku(""); setPPrice(""); setPCost(""); setPStock("10"); setPImgUrl(""); setPShortDesc("");
      setShowAddProd(false);
      await loadTab("products");
      setMsg("নতুন পণ্য সফলভাবে যোগ হয়েছে।");
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`"${name}" পণ্যটি ও এর ছবি মুছে ফেলবেন?`)) return;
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

  if (!user) return null;

  const filteredProducts = products.filter((p) => {
    const matchCat = prodCat === "all" || p.category?.slug === prodCat;
    const q = prodSearch.trim().toLowerCase();
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const currentLabel = MENU_GROUPS.flatMap((g) => g.items).find((i) => i.id === tab)?.label || "ড্যাশবোর্ড";

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
        <div>
          <div className="text-sm font-bold text-white">Nahid Shopping Bd</div>
          <div className="text-[11px] text-emerald-400">{user.role}</div>
        </div>
        <button
          onClick={() => { setMobileOpen(false); setDesktopOpen(false); }}
          title="সাইডবার বন্ধ করুন"
          className="px-2 py-1 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white text-sm"
        >
          ✕
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {MENU_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin);
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              <div className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{group.title}</div>
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => loadTab(item.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${
                        active ? "bg-emerald-500 text-white shadow-sm" : "text-slate-200 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <div className="px-2 mb-2 text-[11px] text-slate-400 truncate">{user.email}</div>
        <button onClick={handleLogout} className="w-full py-2 rounded-lg bg-white/10 hover:bg-rose-600 text-white text-xs font-semibold transition">
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full flex text-slate-100">
      {desktopOpen && (
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-slate-950/85 border-r border-white/10 min-h-screen sticky top-0 h-screen">
          {renderSidebarContent()}
        </aside>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] bg-slate-950 border-r border-white/10 h-full shadow-2xl">
            {renderSidebarContent()}
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col w-full">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 bg-slate-950/85 backdrop-blur border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileOpen(true)} aria-label="মেনু খুলুন" className="lg:hidden px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-base font-bold">
              ☰
            </button>
            <button
              onClick={() => setDesktopOpen((v) => !v)}
              aria-label="সাইডবার টগল"
              title={desktopOpen ? "সাইডবার বন্ধ করুন (ফুল স্ক্রিন)" : "সাইডবার খুলুন"}
              className="hidden lg:inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-base font-bold"
            >
              {desktopOpen ? "☰" : "⋮"}
            </button>
            <h1 className="text-base font-bold text-white truncate">{currentLabel}</h1>
          </div>
          <button onClick={handleLogout} className="px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-bold hover:bg-slate-200 shrink-0">
            Logout
          </button>
        </header>

        <main className="flex-1 w-full p-4 sm:p-6 space-y-4">
          {msg && <div className="p-3 rounded-xl bg-amber-100 text-amber-900 text-xs font-medium">{msg}</div>}
          {loading && <div className="p-4 rounded-xl bg-white/10 text-slate-200 text-sm">লোড হচ্ছে...</div>}

          {/* LIVE DASHBOARD */}
          {!loading && tab === "dashboard" && (
            <div className="space-y-4 w-full">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-slate-900/90 border border-white/10 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">মোট অর্ডার (লাইভ)</div>
                  <div className="text-2xl font-bold text-white mt-1">{liveStats.totalOrders}</div>
                </div>
                <div className="bg-slate-900/90 border border-white/10 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">পেন্ডিং অর্ডার (লাইভ)</div>
                  <div className="text-2xl font-bold text-amber-400 mt-1">{liveStats.pendingOrders}</div>
                </div>
                <div className="bg-slate-900/90 border border-white/10 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">মোট বিক্রি (লাইভ)</div>
                  <div className="text-2xl font-bold text-emerald-400 mt-1">৳{liveStats.totalSales.toLocaleString("en-IN")}</div>
                </div>
                <div className="bg-slate-900/90 border border-white/10 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">মাসিক নেট লাভ (লাইভ)</div>
                  <div className="text-2xl font-bold text-cyan-400 mt-1">৳{liveStats.netProfit.toLocaleString("en-IN")}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button onClick={() => loadTab("orders")} className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-xs font-bold">অর্ডার দেখুন</button>
                <button onClick={() => { setShowAddProd(true); loadTab("products"); }} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold">+ নতুন পণ্য যোগ</button>
                <button onClick={() => loadTab("banners")} className="px-4 py-2 rounded-lg bg-white text-slate-900 text-xs font-bold">Hero Banners</button>
                <button onClick={() => setShowDemoChart((v) => !v)} className="px-4 py-2 rounded-lg bg-white/10 text-slate-200 text-xs">
                  {showDemoChart ? "ডেমো চার্ট লুকান" : "ডেমো চার্ট দেখুন"}
                </button>
              </div>

              {showDemoChart && <div className="pt-2">{dashboardSlot}</div>}
            </div>
          )}

          {/* ORDERS */}
          {!loading && tab === "orders" && (
            <div className="bg-white text-slate-900 rounded-xl p-4 overflow-x-auto">
              {orders.length === 0 ? (
                <p className="text-sm text-slate-500">এখনো কোনো অর্ডার নেই।</p>
              ) : (
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="text-left border-b border-slate-200">
                      <th className="py-2 pr-3">Order</th><th className="pr-3">Customer</th><th className="pr-3">Phone</th><th className="pr-3">Total</th><th className="pr-3">Status</th><th>Steadfast</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id} className="border-b border-slate-100">
                        <td className="py-2 pr-3 font-mono">{o.orderNo}</td>
                        <td className="pr-3">{o.customerName}</td>
                        <td className="pr-3 font-mono">{o.phone}</td>
                        <td className="pr-3 font-mono font-bold">৳{o.total}</td>
                        <td className="pr-3">{o.status}</td>
                        <td>
                          <button onClick={async () => { await NahidApi.bookSteadfast(o.id); loadTab("orders"); }} className="px-2 py-1 bg-emerald-700 text-white rounded text-[11px]">
                            Book
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* PRODUCTS (WITH ADD PRODUCT FORM + SUPABASE UPLOAD) */}
          {!loading && tab === "products" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setShowAddProd((v) => !v)} className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-xs font-bold">
                  {showAddProd ? "ফর্ম বন্ধ করুন" : "+ নতুন পণ্য যোগ করুন"}
                </button>
              </div>

              {showAddProd && (
                <form onSubmit={handleAddProduct} className="bg-white text-slate-900 rounded-xl p-4 grid gap-3">
                  <div className="font-bold text-sm">নতুন পণ্য যোগ করুন</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder="পণ্যের নাম *" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                    <input required value={pSku} onChange={(e) => setPSku(e.target.value)} placeholder="SKU (যেমন: LAMP-01) *" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                    <select required value={pCatId} onChange={(e) => setPCatId(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-xs">
                      <option value="">ক্যাটাগরি সিলেক্ট করুন</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <input required type="number" min={0} value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="বিক্রয় মূল্য (৳) *" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                    <input required type="number" min={0} value={pCost} onChange={(e) => setPCost(e.target.value)} placeholder="ক্রয় মূল্য (৳) *" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                    <input type="number" min={0} value={pStock} onChange={(e) => setPStock(e.target.value)} placeholder="স্টক সংখ্যা" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                  </div>
                  <input value={pShortDesc} onChange={(e) => setPShortDesc(e.target.value)} placeholder="সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                  <div className="space-y-2">
                    <label className="text-xs font-semibold block">পণ্যের ছবি (Supabase-এ আপলোড হবে)</label>
                    <input type="file" accept="image/webp,image/jpeg,image/png" onChange={(e) => e.target.files?.[0] && uploadProductPhoto(e.target.files[0])} className="text-xs" />
                    <input value={pImgUrl} onChange={(e) => setPImgUrl(e.target.value)} placeholder="অথবা https://... ছবির লিংক" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                  </div>
                  <button disabled={busy} type="submit" className="justify-self-start px-5 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold">
                    {busy ? "অপেক্ষা করুন..." : "পণ্য সেভ করুন"}
                  </button>
                </form>
              )}

              <div className="bg-white text-slate-900 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap gap-2 items-center">
                  <input value={prodSearch} onChange={(e) => setProdSearch(e.target.value)} placeholder="পণ্য বা SKU খুঁজুন..." className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs min-w-[180px]" />
                  <select value={prodCat} onChange={(e) => setProdCat(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs">
                    <option value="all">সব ক্যাটাগরি ({products.length})</option>
                    {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                  {selectedIds.length > 0 && (
                    <button onClick={handleBulkDelete} className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-bold">
                      সিলেক্ট করা {selectedIds.length}টি মুছুন
                    </button>
                  )}
                  <button onClick={handleDeleteAllSample} className="px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold ml-auto">
                    সব ডেমো পণ্য মুছুন
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="text-left border-b border-slate-200">
                        <th className="py-2 pr-2">
                          <input
                            type="checkbox"
                            checked={filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p.id))}
                            onChange={(e) => setSelectedIds(e.target.checked ? filteredProducts.map((p) => p.id) : [])}
                          />
                        </th>
                        <th className="pr-2">SKU</th><th className="pr-2">পণ্য</th><th className="pr-2">ক্যাটাগরি</th><th className="pr-2">দাম</th><th className="pr-2">স্টক</th><th>অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((p) => (
                        <tr key={p.id} className="border-b border-slate-100">
                          <td className="py-2 pr-2">
                            <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={(e) => setSelectedIds((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id)))} />
                          </td>
                          <td className="pr-2 font-mono">{p.sku}</td>
                          <td className="pr-2 font-semibold">{p.name}</td>
                          <td className="pr-2">{p.category?.name || "-"}</td>
                          <td className="pr-2 font-mono font-bold">৳{p.price}</td>
                          <td className="pr-2 font-mono">{p.stock}</td>
                          <td>
                            <button onClick={() => handleDeleteProduct(p.id, p.name)} className="px-2 py-1 bg-rose-100 text-rose-700 rounded text-[11px] font-bold">মুছুন</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {!loading && tab === "categories" && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiJson("/api/categories", { method: "POST", body: JSON.stringify({ name: catName, slug: catSlug }) });
                    setCatName(""); setCatSlug("");
                    await loadTab("categories");
                    setMsg("ক্যাটাগরি যোগ হয়েছে।");
                  } catch (err: any) { setMsg(err.message); }
                }}
                className="bg-white text-slate-900 rounded-xl p-4 flex flex-wrap gap-2"
              >
                <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="ক্যাটাগরির নাম" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                <input required value={catSlug} onChange={(e) => setCatSlug(e.target.value)} placeholder="slug (যেমন: home-decor)" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold">+ যোগ করুন</button>
              </form>
              <div className="bg-white text-slate-900 rounded-xl p-4 divide-y divide-slate-100">
                {categories.map((c) => (
                  <div key={c.id} className="py-2 flex justify-between items-center text-xs">
                    <span className="font-semibold">{c.name} <span className="text-slate-400 font-mono">({c.slug})</span></span>
                    <button
                      onClick={async () => {
                        await apiJson("/api/categories", { method: "PATCH", body: JSON.stringify({ id: c.id, visible: !c.visible }) });
                        loadTab("categories");
                      }}
                      className={`px-2.5 py-1 rounded-full font-bold ${c.visible ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}
                    >
                      {c.visible ? "On" : "Off"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BANNERS */}
          {!loading && tab === "banners" && isAdmin && (
            <div className="bg-white text-slate-900 rounded-xl p-4">
              <HeroBannerManager products={products} />
            </div>
          )}

          {/* COUPONS */}
          {!loading && tab === "coupons" && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiJson("/api/coupons", {
                      method: "POST",
                      body: JSON.stringify({ code: cpCode, type: cpType, value: Number(cpVal), minOrder: Number(cpMin), maxUses: Number(cpMaxUses) }),
                    });
                    setCpCode(""); setCpVal("");
                    await loadTab("coupons");
                    setMsg("কুপন তৈরি হয়েছে।");
                  } catch (err: any) { setMsg(err.message); }
                }}
                className="bg-white text-slate-900 rounded-xl p-4 flex flex-wrap gap-2"
              >
                <input required value={cpCode} onChange={(e) => setCpCode(e.target.value)} placeholder="কুপন কোড (SAVE10)" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                <select value={cpType} onChange={(e) => setCpType(e.target.value as any)} className="px-3 py-2 border border-slate-200 rounded-lg text-xs">
                  <option value="PERCENT">% ছাড়</option>
                  <option value="FIXED">৳ ফিক্সড ছাড়</option>
                </select>
                <input required type="number" value={cpVal} onChange={(e) => setCpVal(e.target.value)} placeholder="মান" className="px-3 py-2 border border-slate-200 rounded-lg text-xs w-24" />
                <input type="number" value={cpMin} onChange={(e) => setCpMin(e.target.value)} placeholder="ন্যূনতম অর্ডার" className="px-3 py-2 border border-slate-200 rounded-lg text-xs w-28" />
                <input type="number" value={cpMaxUses} onChange={(e) => setCpMaxUses(e.target.value)} placeholder="সর্বোচ্চ ব্যবহার" className="px-3 py-2 border border-slate-200 rounded-lg text-xs w-28" />
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold">+ কুপন যোগ</button>
              </form>
              <div className="bg-white text-slate-900 rounded-xl p-4 divide-y divide-slate-100">
                {(extraData?.coupons || []).length === 0 ? (
                  <p className="text-xs text-slate-500">এখনো কোনো কুপন নেই।</p>
                ) : (
                  (extraData?.coupons || []).map((c: any) => (
                    <div key={c.id} className="py-2 flex justify-between text-xs">
                      <span className="font-mono font-bold">{c.code}</span>
                      <span>{c.type === "PERCENT" ? `${c.value}%` : `৳${c.value}`} • ব্যবহৃত {c.usedCount}/{c.maxUses}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* BLOCKED NUMBERS */}
          {!loading && tab === "blocked" && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiJson("/api/blocked-numbers", { method: "POST", body: JSON.stringify({ phone: blkPhone, reason: blkReason }) });
                    setBlkPhone(""); setBlkReason("");
                    await loadTab("blocked");
                    setMsg("নম্বর ব্লক করা হয়েছে।");
                  } catch (err: any) { setMsg(err.message); }
                }}
                className="bg-white text-slate-900 rounded-xl p-4 flex flex-wrap gap-2"
              >
                <input required value={blkPhone} onChange={(e) => setBlkPhone(e.target.value)} placeholder="ফোন নম্বর (01...)" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                <input value={blkReason} onChange={(e) => setBlkReason(e.target.value)} placeholder="কারণ (ঐচ্ছিক)" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                <button type="submit" className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-bold">ব্লক করুন</button>
              </form>
              <div className="bg-white text-slate-900 rounded-xl p-4 divide-y divide-slate-100">
                {(extraData?.numbers || []).length === 0 ? (
                  <p className="text-xs text-slate-500">কোনো ব্লকড নম্বর নেই।</p>
                ) : (
                  (extraData?.numbers || []).map((n: any) => (
                    <div key={n.phone} className="py-2 flex justify-between items-center text-xs">
                      <span><strong className="font-mono">{n.phone}</strong> — {n.reason || "-"}</span>
                      <button
                        onClick={async () => {
                          await apiJson(`/api/blocked-numbers?phone=${encodeURIComponent(n.phone)}`, { method: "DELETE" });
                          loadTab("blocked");
                        }}
                        className="px-2 py-1 bg-slate-200 rounded text-[11px] font-bold"
                      >
                        আনব্লক
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* EXPENSES */}
          {!loading && tab === "expenses" && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiJson("/api/expenses", { method: "POST", body: JSON.stringify({ category: exCat, amount: Number(exAmt), note: exNote }) });
                    setExAmt(""); setExNote("");
                    await loadTab("expenses");
                    setMsg("খরচ যোগ হয়েছে।");
                  } catch (err: any) { setMsg(err.message); }
                }}
                className="bg-white text-slate-900 rounded-xl p-4 flex flex-wrap gap-2"
              >
                <input required value={exCat} onChange={(e) => setExCat(e.target.value)} placeholder="খরচের খাত" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                <input required type="number" value={exAmt} onChange={(e) => setExAmt(e.target.value)} placeholder="টাকা (৳)" className="px-3 py-2 border border-slate-200 rounded-lg text-xs w-28" />
                <input value={exNote} onChange={(e) => setExNote(e.target.value)} placeholder="নোট" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold">+ খরচ যোগ</button>
              </form>
              <div className="bg-white text-slate-900 rounded-xl p-4 divide-y divide-slate-100">
                {expenses.length === 0 ? (
                  <p className="text-xs text-slate-500">কোনো খরচ এন্ট্রি নেই।</p>
                ) : (
                  expenses.map((ex) => (
                    <div key={ex.id} className="flex justify-between py-2 text-xs">
                      <span>{ex.category} — {ex.note}</span>
                      <strong>৳{ex.amount}</strong>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* FEATURES TOGGLE */}
          {!loading && tab === "features" && (
            <div className="bg-white text-slate-900 rounded-xl p-4 divide-y divide-slate-100">
              {(extraData?.flags || []).length === 0 ? (
                <p className="text-xs text-slate-500">কোনো ফিচার ফ্ল্যাগ পাওয়া যায়নি।</p>
              ) : (
                (extraData?.flags || []).map((f: any) => (
                  <div key={f.key} className="py-2.5 flex justify-between items-center text-xs">
                    <div>
                      <div className="font-bold">{f.name || f.key}</div>
                      <div className="text-slate-500 font-mono text-[11px]">{f.phase} • {f.key}</div>
                    </div>
                    <button
                      onClick={async () => {
                        try {
                          await apiJson("/api/features", { method: "PATCH", body: JSON.stringify({ key: f.key, enabled: !f.enabled }) });
                          loadTab("features");
                        } catch (err: any) { setMsg(err.message); }
                      }}
                      className={`px-3 py-1 rounded-full font-bold ${f.enabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}
                    >
                      {f.enabled ? "ON" : "OFF"}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* STAFF WHITELIST */}
          {!loading && tab === "staff" && isAdmin && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiJson("/api/staff/whitelist", { method: "POST", body: JSON.stringify({ email: stEmail, name: stName, role: stRole }) });
                    setStEmail(""); setStName("");
                    await loadTab("staff");
                    setMsg("স্টাফ যোগ হয়েছে।");
                  } catch (err: any) { setMsg(err.message); }
                }}
                className="bg-white text-slate-900 rounded-xl p-4 flex flex-wrap gap-2"
              >
                <input required type="email" value={stEmail} onChange={(e) => setStEmail(e.target.value)} placeholder="Gmail ঠিকানা" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                <input required value={stName} onChange={(e) => setStName(e.target.value)} placeholder="নাম" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
                <select value={stRole} onChange={(e) => setStRole(e.target.value as any)} className="px-3 py-2 border border-slate-200 rounded-lg text-xs">
                  <option value="Moderator">Moderator</option>
                  <option value="Admin">Admin</option>
                </select>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold">+ স্টাফ যোগ</button>
              </form>
              <div className="bg-white text-slate-900 rounded-xl p-4 divide-y divide-slate-100">
                {(extraData?.staff || []).map((s: any) => (
                  <div key={s.id} className="py-2 flex justify-between items-center text-xs">
                    <div>
                      <div className="font-bold">{s.name} ({s.role})</div>
                      <div className="text-slate-500">{s.email}</div>
                    </div>
                    {!s.isOwner ? (
                      <button
                        onClick={async () => {
                          await apiJson("/api/staff/whitelist", { method: "PATCH", body: JSON.stringify({ id: s.id, status: s.status === "Active" ? "Suspended" : "Active" }) });
                          loadTab("staff");
                        }}
                        className={`px-2.5 py-1 rounded-full font-bold ${s.status === "Active" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}
                      >
                        {s.status}
                      </button>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold">Owner</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {!loading && tab === "settings" && isAdmin && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiJson("/api/settings", {
                    method: "PATCH",
                    body: JSON.stringify({
                      storeName: settingsForm.storeName,
                      phone: settingsForm.phone,
                      deliveryInside: Number(settingsForm.deliveryInside || 0),
                      deliverySuburbs: Number(settingsForm.deliverySuburbs || 0),
                      deliveryOutside: Number(settingsForm.deliveryOutside || 0),
                      packagingEst: Number(settingsForm.packagingEst || 0),
                    }),
                  });
                  setMsg("সেটিংস সেভ হয়েছে।");
                } catch (err: any) { setMsg(err.message); }
              }}
              className="bg-white text-slate-900 rounded-xl p-4 grid gap-3 max-w-2xl"
            >
              <div className="font-bold text-sm">স্টোর সেটিংস</div>
              <input value={settingsForm.storeName || ""} onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })} placeholder="দোকানের নাম" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <input value={settingsForm.phone || ""} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} placeholder="ফোন নম্বর" className="px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <label className="text-[11px]">ঢাকার ভেতরে (৳)<input type="number" value={settingsForm.deliveryInside ?? 0} onChange={(e) => setSettingsForm({ ...settingsForm, deliveryInside: e.target.value })} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
                <label className="text-[11px]">ঢাকা সাব-আরবান (৳)<input type="number" value={settingsForm.deliverySuburbs ?? 0} onChange={(e) => setSettingsForm({ ...settingsForm, deliverySuburbs: e.target.value })} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
                <label className="text-[11px]">ঢাকার বাইরে (৳)<input type="number" value={settingsForm.deliveryOutside ?? 0} onChange={(e) => setSettingsForm({ ...settingsForm, deliveryOutside: e.target.value })} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
                <label className="text-[11px]">প্যাকেজিং খরচ (৳)<input type="number" value={settingsForm.packagingEst ?? 0} onChange={(e) => setSettingsForm({ ...settingsForm, packagingEst: e.target.value })} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs" /></label>
              </div>
              <button type="submit" className="justify-self-start px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold">সেটিংস সেভ করুন</button>
            </form>
          )}

          {/* P&L */}
          {!loading && tab === "pl" && pl && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(pl.waterfall || {}).map(([k, v]: any) => (
                <div key={k} className="bg-white text-slate-900 rounded-xl p-4 border border-slate-200">
                  <div className="text-[11px] text-slate-500">{k}</div>
                  <div className="text-xl font-bold font-mono">৳{v}</div>
                </div>
              ))}
            </div>
          )}

          {/* REVIEWS */}
          {!loading && tab === "reviews" && (
            <div className="bg-white text-slate-900 rounded-xl p-4 divide-y divide-slate-100">
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-500">কোনো রিভিউ নেই।</p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="flex justify-between py-2 text-xs">
                    <span>{r.authorName} ({r.rating}★): {r.comment}</span>
                    <span className="text-blue-700 font-semibold">{r.status}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* READ-ONLY TABLES: CUSTOMERS, STOCK, QR, AUDIT, TRASH */}
          {!loading && ["customers", "stock", "qr", "audit", "trash"].includes(tab) && (
            <div className="bg-white text-slate-900 rounded-xl p-4">
              {(() => {
                const list = extraData?.customers || extraData?.alerts || extraData?.tokens || extraData?.logs || extraData?.items;
                if (!Array.isArray(list) || list.length === 0) return <p className="text-xs text-slate-500">এখনো কোনো তথ্য নেই।</p>;
                return (
                  <div className="divide-y divide-slate-100">
                    {list.map((row: any, idx: number) => (
                      <div key={row.id || row.phone || idx} className="py-2 flex flex-wrap justify-between gap-2 text-xs">
                        <span className="font-semibold">{row.name || row.phone || row.action || row.code || row.entityType || `Item #${idx + 1}`}</span>
                        <span className="text-slate-600 font-mono">{row.totalOrders !== undefined ? `${row.totalOrders} orders` : row.status || row.createdAt?.slice?.(0, 10) || ""}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
