"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export function AdminQuickLink() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/admin-check", { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { isAdmin: false }))
      .then((d) => {
        if (active && d?.isAdmin) setIsAdmin(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!isAdmin) return null;

  return (
    <Link
      href="/admin"
      className="fixed bottom-20 left-3 z-50 px-3.5 py-2 rounded-full bg-slate-900 text-white text-xs font-bold shadow-lg border border-white/15 hover:bg-emerald-600 transition"
    >
      Admin Panel →
    </Link>
  );
}
