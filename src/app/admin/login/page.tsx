"use client";
import React, { useEffect, useState } from "react";
import "../glass-theme.css";
import {
  completeFirebaseRedirectIfAny,
  signInAdminWithGoogleFirebase,
} from "@/lib/firebase-client";

export default function AdminLoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    completeFirebaseRedirectIfAny("admin")
      .then((res) => {
        if (res) window.location.href = "/admin";
      })
      .catch((err: any) => {
        setError(err?.message || "লগইন সম্পন্ন হয়নি।");
      });
  }, []);

  async function handleGoogleLogin() {
    setError("");
    setLoading(true);
    try {
      const res = await signInAdminWithGoogleFirebase();
      if (res && !(res as any).redirecting) {
        window.location.href = "/admin";
      }
    } catch (err: any) {
      setError(err?.message || "লগইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।");
      setLoading(false);
    }
  }

  return (
    <div className="admin-theme-dark min-h-screen flex items-center justify-center p-4">
      <div className="ns-glass-card w-full max-w-sm rounded-3xl p-8 space-y-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#9A5B25] text-white font-bold text-xl flex items-center justify-center">
            N
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Nahid Shopping Bd</h1>
            <p className="text-xs text-slate-300 mt-1">Admin Sign-In</p>
          </div>
        </div>
        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-medium">
            {error}
          </div>
        )}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full h-11 rounded-xl bg-white text-[#1C1917] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-stone-100 transition disabled:opacity-60"
        >
          {loading ? "যাচাই হচ্ছে..." : "Continue with Google"}
        </button>
      </div>
    </div>
  );
}
