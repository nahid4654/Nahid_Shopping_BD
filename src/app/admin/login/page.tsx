'use client';
import React, { useState } from 'react';
import '../glass-theme.css';
import { signInAdminWithGoogleFirebase } from '@/lib/firebase-client';

export default function AdminLoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGoogleLogin() {
    setError('');
    setLoading(true);
    try {
      await signInAdminWithGoogleFirebase();
      window.location.href = '/admin';
    } catch (err: any) {
      setError(err?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-theme-dark min-h-screen flex items-center justify-center p-4">
      <div className="ns-glass-card w-full max-w-md rounded-3xl p-8 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-white">Nahid Shopping Bd</h1>
          <p className="text-xs text-emerald-300 mt-1">Firebase Google Sign-In · Invite-Only Admin</p>
        </div>
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
          পাবলিক Sign-Up বন্ধ। কেবল <b>OWNER_ADMIN_EMAIL</b> অথবা <b>Staff Whitelist</b>-এ থাকা Gmail দিয়েই প্রবেশ করা যাবে। অন্য যেকোনো Gmail-এ <b>Access Denied</b> দেখাবে।
        </div>
        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-semibold">
            {error}
          </div>
        )}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full h-11 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 text-slate-950 font-bold text-sm hover:brightness-110 transition disabled:opacity-60"
        >
          {loading ? 'যাচাই হচ্ছে...' : 'Continue with Google (Firebase) →'}
        </button>
      </div>
    </div>
  );
}
