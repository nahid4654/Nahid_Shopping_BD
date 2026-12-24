"use client";
import React, { useState } from "react";
import "../glass-theme.css";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "ইমেইল বা পাসওয়ার্ড মেলেনি।");
        setLoading(false);
        return;
      }
      window.location.href = "/admin";
    } catch {
      setError("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।");
      setLoading(false);
    }
  }

  return (
    <div className="admin-theme-dark min-h-screen flex items-center justify-center p-4">
      <div className="ns-glass-card w-full max-w-sm rounded-3xl p-8 space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#9A5B25] text-white font-bold text-xl flex items-center justify-center">
            N
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Nahid Shopping Bd</h1>
            <p className="text-xs text-slate-300 mt-1">Admin Sign-In</p>
          </div>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-medium text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin Gmail"
            required
            className="w-full h-11 px-3.5 rounded-xl bg-slate-900/70 border border-slate-700 text-white placeholder-slate-400 text-sm outline-none"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin Password"
            required
            className="w-full h-11 px-3.5 rounded-xl bg-slate-900/70 border border-slate-700 text-white placeholder-slate-400 text-sm outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-white text-[#1C1917] font-bold text-sm hover:bg-stone-100 transition disabled:opacity-60"
          >
            {loading ? "যাচাই হচ্ছে..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
