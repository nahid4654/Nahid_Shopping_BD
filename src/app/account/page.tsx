"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { signInCustomerWithGoogleFirebase, signOutCustomer } from "@/lib/firebase-client";

export default function AccountPage() {
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/auth/customer-session")
      .then((r) => r.json())
      .then((d) => setCustomer(d.customer || null))
      .finally(() => setLoading(false));
  }, []);

  const fetchOrders = async (p: string) => {
    setMsg("");
    const res = await fetch(`/api/customer/orders?phone=${encodeURIComponent(p)}`);
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "অর্ডার লোড হয়নি");
      return;
    }
    setOrders(data.orders || []);
    if (!data.orders?.length) setMsg("এই নম্বরে কোনো অর্ডার পাওয়া যায়নি।");
  };

  const handleLogin = async () => {
    setMsg("");
    try {
      const c = await signInCustomerWithGoogleFirebase();
      setCustomer(c);
    } catch (e: any) {
      setMsg(e?.message || "লগইন হয়নি");
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#1C1917] pb-20">
      <header className="sticky top-0 z-30 bg-white border-b border-[#E7E5E4] px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-[#9A5B25] text-white font-bold flex items-center justify-center text-sm">
            N
          </span>
          <span className="font-bold text-sm">Nahid Shopping Bd</span>
        </Link>
        <Link href="/" className="text-xs font-medium text-[#57534E]">← স্টোরে ফিরুন</Link>
      </header>

      <div className="max-w-lg mx-auto p-4 space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl p-6 text-center text-sm text-[#57534E]">যাচাই হচ্ছে...</div>
        ) : !customer ? (
          <div className="bg-white border border-[#E7E5E4] rounded-2xl p-6 text-center space-y-4">
            <h1 className="text-lg font-bold">আমার অ্যাকাউন্ট</h1>
            <p className="text-xs text-[#57534E]">
              অর্ডার হিস্ট্রি ও ডেলিভারি স্ট্যাটাস দেখতে Google দিয়ে সাইন ইন করুন।
            </p>
            {msg && <p className="text-xs text-rose-600">{msg}</p>}
            <button
              type="button"
              onClick={handleLogin}
              className="w-full h-11 rounded-xl bg-[#1C1917] text-white text-sm font-semibold"
            >
              Continue with Google
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white border border-[#E7E5E4] rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-sm">{customer.name}</div>
                <div className="text-xs text-[#57534E]">{customer.email}</div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await signOutCustomer();
                  setCustomer(null);
                  setOrders([]);
                }}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-[#E7E5E4]"
              >
                Logout
              </button>
            </div>

            <div className="bg-white border border-[#E7E5E4] rounded-2xl p-4 space-y-3">
              <h2 className="font-bold text-sm">My Orders (আমার অর্ডার)</h2>
              <div className="flex gap-2">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="অর্ডারে ব্যবহৃত ফোন নম্বর"
                  className="flex-1 h-10 px-3 rounded-xl border border-[#E7E5E4] text-sm"
                />
                <button
                  type="button"
                  onClick={() => fetchOrders(phone)}
                  className="px-4 h-10 rounded-xl bg-[#1C1917] text-white text-xs font-semibold"
                >
                  খুঁজুন
                </button>
              </div>
              {msg && <p className="text-xs text-[#57534E]">{msg}</p>}
              <div className="space-y-2.5">
                {orders.map((o) => (
                  <div key={o.id} className="border border-[#E7E5E4] rounded-xl p-3 space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold">{o.orderNo}</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">
                        {o.status}
                      </span>
                    </div>
                    <div className="text-xs text-[#57534E]">
                      {o.items?.map((it: any) => `${it.name} ×${it.qty}`).join(", ")}
                    </div>
                    <div className="flex justify-between text-xs pt-1">
                      <span className="price font-bold">মোট: ৳{o.totalAmount}</span>
                      {o.trackingCode && <span>ট্র্যাকিং: {o.trackingCode}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
