"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CustomerAuthPanel } from "@/components/CustomerAuthPanel";
import { completeFirebaseRedirectIfAny, signOutCustomer } from "@/lib/firebase-client";

export default function AccountPage() {
  const [customer, setCustomer] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  const loadOrders = async () => {
    try {
      const res = await fetch("/api/customer/orders");
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setOrders(data.orders || []);
        if (data.message) setMsg(data.message);
        else if (!data.orders?.length) setMsg("এখনো কোনো অর্ডার নেই।");
      }
    } catch {}
  };

  useEffect(() => {
    let active = true;
    const withTimeout = <T,>(p: Promise<T>, ms = 3000): Promise<T | null> =>
      Promise.race([
        p.catch(() => null),
        new Promise<null>((r) => setTimeout(() => r(null), ms)),
      ]);

    (async () => {
      const redirected = await withTimeout(completeFirebaseRedirectIfAny("customer"), 4000);
      if (active && redirected) {
        setCustomer(redirected);
        await loadOrders();
        return;
      }
      const res = await withTimeout(fetch("/api/auth/customer-session"), 3000);
      if (active && res?.ok) {
        const d = await res.json().catch(() => ({}));
        if (d.customer) {
          setCustomer(d.customer);
          await loadOrders();
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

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

      <div className="max-w-md mx-auto p-4 space-y-4">
        {!customer ? (
          <div className="bg-white border border-[#E7E5E4] rounded-2xl p-5">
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
            <div className="bg-white border border-[#E7E5E4] rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-sm">{customer.name}</div>
                <div className="text-xs text-[#57534E]">{customer.phone || customer.email}</div>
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
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm">My Orders (আমার অর্ডার)</h2>
                <Link href="/track" className="text-[11px] font-semibold text-[#9A5B25]">
                  Track Order →
                </Link>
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
