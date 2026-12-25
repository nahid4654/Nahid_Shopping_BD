"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CustomerAuthPanel } from "@/components/CustomerAuthPanel";
import { completeFirebaseRedirectIfAny, signOutCustomer } from "@/lib/firebase-client";

type AccountTab = "orders" | "address" | "support" | "profile";

type SavedAddress = {
  fullName: string;
  phone: string;
  area: string;
  address: string;
};

const ADDRESS_STORAGE_KEY = "ns_saved_customer_address";

const STATUS_STYLE: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-800",
  Confirmed: "bg-blue-100 text-blue-800",
  Processing: "bg-indigo-100 text-indigo-800",
  Shipped: "bg-purple-100 text-purple-800",
  Delivered: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-rose-100 text-rose-800",
  Returned: "bg-stone-200 text-stone-700",
};

export function AccountClient({ initialCustomer }: { initialCustomer: any }) {
  const [customer, setCustomer] = useState<any>(initialCustomer);
  const [tab, setTab] = useState<AccountTab>("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [msg, setMsg] = useState("");
  const [addrMsg, setAddrMsg] = useState("");

  const [savedAddress, setSavedAddress] = useState<SavedAddress>({
    fullName: initialCustomer?.name || "",
    phone: initialCustomer?.phone || "",
    area: "ঢাকার ভেতরে",
    address: "",
  });

  const loadOrders = async () => {
    try {
      const res = await fetch("/api/customer/orders", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setOrders(data.orders || []);
        if (data.message) setMsg(data.message);
        else if (!data.orders?.length) setMsg("এখনো কোনো অর্ডার নেই।");
        else setMsg("");
      }
    } catch {
      setMsg("অর্ডার তথ্য লোড করা যায়নি।");
    } finally {
      setOrdersLoaded(true);
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ADDRESS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setSavedAddress((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    let active = true;
    if (initialCustomer) {
      loadOrders();
      return;
    }

    (async () => {
      try {
        const redirected = await completeFirebaseRedirectIfAny("customer");
        if (active && redirected) {
          setCustomer(redirected);
          await loadOrders();
        }
      } catch {}
    })();

    return () => {
      active = false;
    };
  }, [initialCustomer]);

  const stats = useMemo(() => {
    const total = orders.length;
    const delivered = orders.filter((o) => o.status === "Delivered").length;
    const active = orders.filter((o) => !["Delivered", "Cancelled", "Returned"].includes(o.status)).length;
    const spent = orders
      .filter((o) => o.status !== "Cancelled")
      .reduce((sum, o) => sum + Number(o.totalAmount ?? o.total ?? 0), 0);
    return { total, delivered, active, spent };
  }, [orders]);

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(savedAddress));
      setAddrMsg("ঠিকানা এই ডিভাইসে সেভ করা হয়েছে।");
      setTimeout(() => setAddrMsg(""), 3000);
    } catch {
      setAddrMsg("ঠিকানা সেভ করা যায়নি।");
    }
  };

  const handleLogout = async () => {
    await signOutCustomer();
    setCustomer(null);
    setOrders([]);
    setOrdersLoaded(false);
    setMsg("");
  };

  const initialLetter = String(customer?.name || customer?.email || "U").trim().charAt(0).toUpperCase();

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#1C1917] pb-20">
      <header className="sticky top-0 z-30 bg-white border-b border-[#E7E5E4] px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-[#9A5B25] text-white font-bold flex items-center justify-center text-sm">
            N
          </span>
          <span className="font-bold text-sm">Nahid Shopping Bd</span>
        </Link>
        <Link href="/" className="text-xs font-medium text-[#57534E] hover:text-[#1C1917]">
          ← স্টোরে ফিরুন
        </Link>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {!customer ? (
          <div className="max-w-md mx-auto bg-white border border-[#E7E5E4] rounded-2xl p-5 mt-4">
            {msg && <p className="text-xs text-red-600 mb-3 text-center">{msg}</p>}
            <CustomerAuthPanel
              title="আমার অ্যাকাউন্ট"
              subtitle="অর্ডার হিস্ট্রি ও ডেলিভারি স্ট্যাটাস দেখতে সাইন ইন করুন।"
              onSuccess={async (c) => {
                setCustomer(c);
                setMsg("");
                await loadOrders();
              }}
            />
          </div>
        ) : (
          <>
            {/* Profile Header */}
            <section className="bg-white border border-[#E7E5E4] rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full bg-[#9A5B25]/15 text-[#9A5B25] font-bold text-lg flex items-center justify-center shrink-0 overflow-hidden">
                  {customer.picture ? (
                    <img src={customer.picture} alt={customer.name} className="w-full h-full object-cover" />
                  ) : (
                    initialLetter
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm sm:text-base truncate">{customer.name}</div>
                  <div className="text-xs text-[#57534E] truncate">{customer.phone || customer.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#E7E5E4] hover:bg-stone-50 shrink-0"
              >
                Logout
              </button>
            </section>

            {/* Quick Order Stats */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-white border border-[#E7E5E4] rounded-xl p-3">
                <div className="text-[11px] text-[#78716C]">মোট অর্ডার</div>
                <div className="text-lg font-bold mt-0.5">{stats.total}</div>
              </div>
              <div className="bg-white border border-[#E7E5E4] rounded-xl p-3">
                <div className="text-[11px] text-[#78716C]">চলমান অর্ডার</div>
                <div className="text-lg font-bold text-amber-700 mt-0.5">{stats.active}</div>
              </div>
              <div className="bg-white border border-[#E7E5E4] rounded-xl p-3">
                <div className="text-[11px] text-[#78716C]">ডেলিভারড</div>
                <div className="text-lg font-bold text-emerald-700 mt-0.5">{stats.delivered}</div>
              </div>
              <div className="bg-white border border-[#E7E5E4] rounded-xl p-3">
                <div className="text-[11px] text-[#78716C]">মোট কেনাকাটা</div>
                <div className="text-lg font-bold text-[#9A5B25] mt-0.5">৳{stats.spent.toLocaleString("en-IN")}</div>
              </div>
            </section>

            {/* Navigation Tabs */}
            <nav className="grid grid-cols-4 gap-1.5 bg-[#F2F0EB] p-1 rounded-xl">
              {(
                [
                  ["orders", "অর্ডার"],
                  ["address", "ঠিকানা"],
                  ["support", "সাপোর্ট"],
                  ["profile", "প্রোফাইল"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`py-2 rounded-lg text-xs font-semibold transition ${
                    tab === id ? "bg-white text-[#1C1917] shadow-sm" : "text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            {/* Tab 1: My Orders */}
            {tab === "orders" && (
              <section className="bg-white border border-[#E7E5E4] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm">আমার অর্ডার (My Orders)</h2>
                  <Link href="/track" className="text-[11px] font-semibold text-[#9A5B25]">
                    Track Order →
                  </Link>
                </div>

                {!ordersLoaded && <p className="text-xs text-[#78716C]">অর্ডার তালিকা দেখা হচ্ছে...</p>}
                {ordersLoaded && orders.length === 0 && (
                  <div className="text-center py-6 space-y-2">
                    <p className="text-xs text-[#57534E]">{msg || "এখনো কোনো অর্ডার নেই।"}</p>
                    <Link
                      href="/"
                      className="inline-block px-4 py-2 rounded-lg bg-[#1C1917] text-white text-xs font-semibold"
                    >
                      কেনাকাটা শুরু করুন
                    </Link>
                  </div>
                )}

                <div className="space-y-2.5">
                  {orders.map((o) => (
                    <div key={o.id} className="border border-[#E7E5E4] rounded-xl p-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold font-mono">{o.orderNo}</span>
                        <span className={`px-2 py-0.5 rounded-full font-semibold ${STATUS_STYLE[o.status] || "bg-amber-100 text-amber-800"}`}>
                          {o.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#57534E]">
                        {o.items?.map((it: any) => `${it.name} ×${it.qty}`).join(", ")}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-[#F5F5F4]">
                        <span className="font-bold">মোট: ৳{Number(o.totalAmount ?? o.total ?? 0).toLocaleString("en-IN")}</span>
                        {o.trackingCode ? (
                          <Link href={`/track`} className="text-[#9A5B25] font-semibold">
                            ট্র্যাকিং: {o.trackingCode}
                          </Link>
                        ) : (
                          <span className="text-[#78716C] text-[11px]">{o.createdAt ? String(o.createdAt).slice(0, 10) : ""}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Tab 2: Saved Delivery Address */}
            {tab === "address" && (
              <section className="bg-white border border-[#E7E5E4] rounded-2xl p-4 space-y-3">
                <div>
                  <h2 className="font-bold text-sm">ডেলিভারি ঠিকানা</h2>
                  <p className="text-[11px] text-[#78716C] mt-0.5">আপনার ঠিকানাটি এই ডিভাইসে সংরক্ষিত থাকবে।</p>
                </div>

                {addrMsg && <p className="text-xs bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg">{addrMsg}</p>}

                <form onSubmit={handleSaveAddress} className="space-y-2.5">
                  <input
                    value={savedAddress.fullName}
                    onChange={(e) => setSavedAddress({ ...savedAddress, fullName: e.target.value })}
                    placeholder="প্রাপকের নাম"
                    required
                    className="w-full h-10 px-3 rounded-xl border border-[#E7E5E4] text-sm"
                  />
                  <input
                    value={savedAddress.phone}
                    onChange={(e) => setSavedAddress({ ...savedAddress, phone: e.target.value })}
                    placeholder="মোবাইল নম্বর (01XXXXXXXXX)"
                    required
                    className="w-full h-10 px-3 rounded-xl border border-[#E7E5E4] text-sm"
                  />
                  <select
                    value={savedAddress.area}
                    onChange={(e) => setSavedAddress({ ...savedAddress, area: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E7E5E4] text-sm bg-white"
                  >
                    <option value="ঢাকার ভেতরে">ঢাকার ভেতরে</option>
                    <option value="ঢাকা সাব-আরবান">ঢাকা সাব-আরবান</option>
                    <option value="ঢাকার বাইরে">ঢাকার বাইরে</option>
                  </select>
                  <textarea
                    value={savedAddress.address}
                    onChange={(e) => setSavedAddress({ ...savedAddress, address: e.target.value })}
                    placeholder="বাসা/রোড, এলাকা, থানা ও জেলা"
                    rows={3}
                    required
                    className="w-full p-3 rounded-xl border border-[#E7E5E4] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#1C1917] text-white text-xs font-bold"
                  >
                    ঠিকানা সেভ করুন
                  </button>
                </form>
              </section>
            )}

            {/* Tab 3: Tracking & Support */}
            {tab === "support" && (
              <section className="bg-white border border-[#E7E5E4] rounded-2xl p-4 space-y-3">
                <h2 className="font-bold text-sm">হেল্প ও সাপোর্ট</h2>
                <div className="space-y-2 text-xs">
                  <Link
                    href="/track"
                    className="flex items-center justify-between p-3 rounded-xl border border-[#E7E5E4] hover:bg-stone-50"
                  >
                    <div>
                      <div className="font-bold">অর্ডার ট্র্যাক করুন</div>
                      <div className="text-[#78716C] text-[11px]">অর্ডার নম্বর বা ফোন দিয়ে লাইভ স্ট্যাটাস দেখুন</div>
                    </div>
                    <span className="text-[#9A5B25] font-bold">→</span>
                  </Link>
                  <div className="p-3 rounded-xl border border-[#E7E5E4] space-y-1">
                    <div className="font-bold">রিটার্ন ও এক্সচেঞ্জ নীতিমালা</div>
                    <p className="text-[#57534E] text-[11px] leading-relaxed">
                      ডেলিভারি ম্যানের সামনে পণ্য দেখে নিন। কোনো সমস্যা বা ভাঙা পণ্য পেলে দ্রুত আমাদের সাপোর্টে যোগাযোগ করলে রিটার্ন বা রিপ্লেসমেন্টের ব্যবস্থা করা হবে।
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Tab 4: Profile Info */}
            {tab === "profile" && (
              <section className="bg-white border border-[#E7E5E4] rounded-2xl p-4 space-y-3">
                <h2 className="font-bold text-sm">অ্যাকাউন্ট তথ্য</h2>
                <div className="divide-y divide-[#F5F5F4] text-xs">
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-[#78716C]">নাম</span>
                    <span className="font-semibold">{customer.name || "-"}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-[#78716C]">ইমেইল</span>
                    <span className="font-semibold truncate">{customer.email || "-"}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-[#78716C]">মোবাইল</span>
                    <span className="font-semibold font-mono">{customer.phone || "যোগ করা হয়নি"}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-[#78716C]">লগইন মাধ্যম</span>
                    <span className="font-semibold uppercase">{customer.provider || "google"}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold"
                >
                  সাইন আউট (Logout)
                </button>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
