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

async function safeGet(url: string) {
  const res = await fetch(url, { credentials: "include", cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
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
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [prodCat, setProdCat] = useState("all");
  const [prodSearch, setProdSearch] = useState("");
  const [pl, setPl] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [extraData, setExtraData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const isAdmin = user?.role === "Administrator" || user?.role === "Admin";

  const loadTab = async (t: TabId) => {
    setTab(t);
    setMobileOpen(false);
    setMsg("");
    setExtraData(null);
    if (t === "dashboard") return;

    setLoading(true);
    try {
      if (t === "orders") setOrders((await NahidApi.getOrders()).orders || []);
      else if (t === "products") {
        setProducts((await NahidApi.getProducts()).products || []);
        setSelectedIds([]);
      } else if (t === "banners") {
        if (products.length === 0) setProducts((await NahidApi.getProducts()).products || []);
      } else if (t === "pl") setPl(await NahidApi.getPL("month"));
      else if (t === "expenses") setExpenses((await NahidApi.getExpenses()).expenses || []);
      else if (t === "reviews") setReviews((await NahidApi.getReviews()).reviews || []);
      else if (t === "customers") setExtraData(await safeGet("/api/customers"));
      else if (t === "blocked") setExtraData(await safeGet("/api/blocked-numbers"));
      else if (t === "categories") setExtraData(await safeGet("/api/categories"));
      else if (t === "stock") setExtraData(await safeGet("/api/stock-alerts"));
      else if (t === "coupons") setExtraData(await safeGet("/api/coupons"));
      else if (t === "qr") setExtraData(await safeGet("/api/qr"));
      else if (t === "features") setExtraData(await safeGet("/api/features"));
      else if (t === "staff") setExtraData(await safeGet("/api/staff/whitelist"));
      else if (t === "audit") setExtraData(await safeGet("/api/security/audit"));
      else if (t === "settings") setExtraData(await safeGet("/api/settings"));
      else if (t === "trash") setExtraData(await safeGet("/api/trash"));
    } catch (e: any) {
      setMsg(e.message || "ডেটা লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  const handleLogout = async () => {
    try {
      await NahidApi.logout();
    } finally {
      setUser(null);
      window.location.href = "/admin/login";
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
          onClick={() => {
            setMobileOpen(false);
            setDesktopOpen(false);
          }}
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
              <div className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </div>
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => loadTab(item.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${
                        active
                          ? "bg-emerald-500 text-white shadow-sm"
                          : "text-slate-200 hover:bg-white/10 hover:text-white"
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
        <button
          onClick={handleLogout}
          className="w-full py-2 rounded-lg bg-white/10 hover:bg-rose-600 text-white text-xs font-semibold transition"
        >
          Logout
        </button>
      </div>
    </div>
  );

  const renderExtraPanel = () => {
    if (!extraData) return <p className="text-sm text-slate-500">কোনো তথ্য পাওয়া যায়নি।</p>;
    const list =
      extraData.customers ||
      extraData.numbers ||
      extraData.categories ||
      extraData.alerts ||
      extraData.coupons ||
      extraData.tokens ||
      extraData.flags ||
      extraData.staff ||
      extraData.logs ||
      extraData.items;

    if (Array.isArray(list)) {
      if (list.length === 0) return <p className="text-sm text-slate-500">এখনো কোনো তথ্য নেই।</p>;
      return (
        <div className="divide-y divide-slate-200">
          {list.map((row: any, idx: number) => (
            <div key={row.id || row.key || row.phone || idx} className="py-2.5 flex flex-wrap justify-between gap-2 text-xs text-slate-800">
              <span className="font-semibold">
                {row.name || row.email || row.code || row.phone || row.action || row.key || row.entityType || `Item #${idx + 1}`}
              </span>
              <span className="text-slate-600 font-mono">
                {row.role || row.status || row.totalOrders !== undefined
                  ? `${row.totalOrders ?? ""} ${row.role ?? ""} ${row.status ?? ""}`.trim()
                  : row.enabled !== undefined
                  ? row.enabled
                    ? "ON"
                    : "OFF"
                  : row.value || row.reason || row.createdAt?.slice?.(0, 10) || ""}
              </span>
            </div>
          ))}
        </div>
      );
    }

    return (
      <pre className="text-xs text-slate-800 bg-slate-50 p-3 rounded-lg overflow-x-auto">
        {JSON.stringify(extraData, null, 2)}
      </pre>
    );
  };

  return (
    <div className="min-h-screen w-full flex text-slate-100">
      {/* Desktop Sidebar (default open, collapsible to full-screen content) */}
      {desktopOpen && (
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-slate-950/85 border-r border-white/10 min-h-screen sticky top-0 h-screen">
          {renderSidebarContent()}
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] bg-slate-950 border-r border-white/10 h-full shadow-2xl">
            {renderSidebarContent()}
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area (expands 100% full screen when desktop sidebar is closed) */}
      <div className="flex-1 min-w-0 flex flex-col w-full">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 bg-slate-950/85 backdrop-blur border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="মেনু খুলুন"
              className="lg:hidden px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-base font-bold"
            >
              ☰
            </button>
            {/* Desktop toggle / three-dot button */}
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

          <button
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-bold hover:bg-slate-200 shrink-0"
          >
            Logout
          </button>
        </header>

        <main className="flex-1 w-full p-4 sm:p-6 space-y-4">
          {msg && (
            <div className="p-3 rounded-xl bg-amber-100 text-amber-900 text-xs font-medium">
              {msg}
            </div>
          )}

          {loading && (
            <div className="p-4 rounded-xl bg-white/10 text-slate-200 text-sm">লোড হচ্ছে...</div>
          )}

          {!loading && tab === "dashboard" && <div className="w-full">{dashboardSlot}</div>}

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
                          <button
                            onClick={async () => { await NahidApi.bookSteadfast(o.id); loadTab("orders"); }}
                            className="px-2 py-1 bg-emerald-700 text-white rounded text-[11px]"
                          >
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

          {!loading && tab === "products" && (
            <div className="bg-white text-slate-900 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="পণ্য বা SKU খুঁজুন..."
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-900 min-w-[180px]"
                />
                <select
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-900"
                >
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
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(p.id)}
                            onChange={(e) => setSelectedIds((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id)))}
                          />
                        </td>
                        <td className="pr-2 font-mono">{p.sku}</td>
                        <td className="pr-2 font-semibold">{p.name}</td>
                        <td className="pr-2">{p.category?.name || "-"}</td>
                        <td className="pr-2 font-mono font-bold">৳{p.price}</td>
                        <td className="pr-2 font-mono">{p.stock}</td>
                        <td>
                          <button onClick={() => handleDeleteProduct(p.id, p.name)} className="px-2 py-1 bg-rose-100 text-rose-700 rounded text-[11px] font-bold">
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

          {!loading && tab === "banners" && isAdmin && (
            <div className="bg-white text-slate-900 rounded-xl p-4">
              <HeroBannerManager products={products} />
            </div>
          )}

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

          {!loading && tab === "expenses" && (
            <div className="bg-white text-slate-900 rounded-xl p-4">
              {expenses.length === 0 ? (
                <p className="text-sm text-slate-500">কোনো খরচ এন্ট্রি নেই।</p>
              ) : (
                expenses.map((ex) => (
                  <div key={ex.id} className="flex justify-between py-2 border-b border-slate-100 text-xs">
                    <span>{ex.category} — {ex.note}</span>
                    <strong>৳{ex.amount}</strong>
                  </div>
                ))
              )}
            </div>
          )}

          {!loading && tab === "reviews" && (
            <div className="bg-white text-slate-900 rounded-xl p-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">কোনো রিভিউ নেই।</p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="flex justify-between py-2 border-b border-slate-100 text-xs">
                    <span>{r.authorName} ({r.rating}★): {r.comment}</span>
                    <span className="text-blue-700 font-semibold">{r.status}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {!loading && ["customers", "blocked", "categories", "stock", "coupons", "qr", "features", "staff", "audit", "settings", "trash"].includes(tab) && (
            <div className="bg-white text-slate-900 rounded-xl p-4">
              {renderExtraPanel()}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
