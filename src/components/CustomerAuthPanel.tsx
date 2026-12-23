"use client";
import { useState } from "react";
import { signInCustomerWithGoogleFirebase } from "@/lib/firebase-client";

export function CustomerAuthPanel({
  onSuccess,
  title = "অ্যাকাউন্টে প্রবেশ করুন",
  subtitle = "সহজে অর্ডার ও ট্র্যাকিংয়ের জন্য লগইন করুন।",
}: {
  onSuccess: (customer: any) => void;
  title?: string;
  subtitle?: string;
}) {
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleGoogle = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await signInCustomerWithGoogleFirebase();
      if (res && !(res as any).redirecting) onSuccess(res);
    } catch (e: any) {
      setError(e?.message || "Google লগইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const endpoint = tab === "signin" ? "/api/auth/customer-login" : "/api/auth/customer-register";
      const payload =
        tab === "signin"
          ? { phone, password }
          : { name, phone, password, confirmPassword };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "অনুরোধ সম্পন্ন হয়নি। আবার চেষ্টা করুন।");
        return;
      }
      onSuccess(data.customer);
    } catch {
      setError("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <h2 className="text-base font-bold text-[#1C1917]">{title}</h2>
        <p className="text-xs text-[#57534E]">{subtitle}</p>
      </div>

      <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F5F5F4] text-xs font-semibold">
        <button
          type="button"
          onClick={() => { setTab("signin"); setError(""); }}
          className={`h-9 rounded-lg transition ${tab === "signin" ? "bg-white shadow-sm text-[#1C1917]" : "text-[#57534E]"}`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => { setTab("signup"); setError(""); }}
          className={`h-9 rounded-lg transition ${tab === "signup" ? "bg-white shadow-sm text-[#1C1917]" : "text-[#57534E]"}`}
        >
          Create Account
        </button>
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={handleGoogle}
        className="w-full h-11 rounded-xl border border-[#E7E5E4] bg-white hover:bg-stone-50 text-[#1C1917] text-sm font-semibold transition disabled:opacity-60"
      >
        Continue with Google
      </button>

      <div className="flex items-center gap-2 text-[11px] text-[#78716C]">
        <span className="flex-1 h-px bg-[#E7E5E4]" />
        <span>অথবা ফোন নম্বর দিয়ে</span>
        <span className="flex-1 h-px bg-[#E7E5E4]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        {tab === "signup" && (
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="আপনার নাম"
            required
            className="w-full h-10 px-3 rounded-xl border border-[#E7E5E4] text-sm bg-white"
          />
        )}
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="মোবাইল নম্বর (017XXXXXXXX)"
          inputMode="tel"
          required
          className="w-full h-10 px-3 rounded-xl border border-[#E7E5E4] text-sm bg-white"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="পাসওয়ার্ড"
          required
          className="w-full h-10 px-3 rounded-xl border border-[#E7E5E4] text-sm bg-white"
        />
        {tab === "signup" && (
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="পাসওয়ার্ডটি আবার লিখুন"
            required
            className="w-full h-10 px-3 rounded-xl border border-[#E7E5E4] text-sm bg-white"
          />
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full h-11 rounded-xl bg-[#1C1917] text-white text-sm font-bold disabled:opacity-60"
        >
          {busy
            ? "যাচাই হচ্ছে..."
            : tab === "signin"
              ? "Sign In"
              : "Create Account"}
        </button>
      </form>
    </div>
  );
}
