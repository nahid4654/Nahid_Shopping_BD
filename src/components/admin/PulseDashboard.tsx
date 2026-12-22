'use client';
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { useAdminTheme } from './AdminThemeProvider';

type DashTab = 'overview' | 'sales' | 'trending';

const REVENUE_7D = [
  { day: 'শনি', sales: 21500 },
  { day: 'রবি', sales: 26800 },
  { day: 'সোম', sales: 24900 },
  { day: 'মঙ্গল', sales: 31200 },
  { day: 'বুধ', sales: 29400 },
  { day: 'বৃহঃ', sales: 38900 },
  { day: 'শুক্র', sales: 44800 },
];

const HOURLY_ORDERS = Array.from({ length: 24 }, (_, hour) => ({
  hour: `${hour}h`,
  orders: [12, 9, 7, 6, 8, 11, 16, 22, 29, 34, 38, 42, 39, 35, 31, 36, 46, 54, 62, 71, 68, 56, 41, 26][hour],
  peak: hour >= 18 && hour <= 21,
}));

function useCountUp(target: number, baseMs: number, animScale: number) {
  const [val, setVal] = useState(animScale === 0 ? target : 0);
  useEffect(() => {
    const dur = Math.round(baseMs * animScale);
    if (dur <= 0) { setVal(target); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, baseMs, animScale]);
  return val;
}

export function PulseDashboard({
  weeklySales = 217500,
  weeklyOrders = 148,
  monthlyNetProfit = 41250,
}: {
  weeklySales?: number;
  weeklyOrders?: number;
  monthlyNetProfit?: number;
}) {
  const { weeklyGoal, animScale } = useAdminTheme();
  const [tab, setTab] = useState<DashTab>('overview');
  const [swapped, setSwapped] = useState(false);

  const animSales = useCountUp(weeklySales, 1100, animScale);
  const animOrders = useCountUp(weeklyOrders, 1050, animScale);
  const animProfit = useCountUp(monthlyNetProfit, 1150, animScale);
  const pct = Math.min(100, Math.round((weeklySales / Math.max(1, weeklyGoal)) * 100));
  const leftToGo = Math.max(0, weeklyGoal - weeklySales);

  const ringCirc = 2 * Math.PI * 64;
  const ringOffset = ringCirc * (1 - pct / 100);

  return (
    <div className="space-y-4">
      {/* Top Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full p-1 bg-slate-900/75 border border-slate-700/60 backdrop-blur-md">
          {(['overview', 'sales', 'trending'] as DashTab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                tab === t
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 shadow-lg shadow-emerald-500/30'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Live: last 7 days
        </div>
      </div>

      {/* Interruptible Tab Views (0.55s Smooth / 0.22s Fast / 0s Off) */}
      <AnimatePresence mode="wait">
        {tab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.55 * animScale }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="ns-glass-card rounded-2xl p-5">
                <div className="text-xs text-slate-400">Weekly Sales (সাপ্তাহিক বিক্রি)</div>
                <div className="text-3xl font-bold font-mono mt-1">৳{animSales.toLocaleString('en-IN')}</div>
              </div>
              <div className="ns-glass-card rounded-2xl p-5">
                <div className="text-xs text-slate-400">Total Orders (মোট অর্ডার)</div>
                <div className="text-3xl font-bold font-mono mt-1">{animOrders}</div>
              </div>
              <div className="ns-glass-card rounded-2xl p-5">
                <div className="text-xs text-slate-400">Monthly Net Profit</div>
                <div className="text-3xl font-bold font-mono text-emerald-400 mt-1">৳{animProfit.toLocaleString('en-IN')}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 ns-glass-card rounded-2xl p-5">
                <div className="text-xs text-slate-400 mb-1">Revenue trend · শেষ ৭ দিন</div>
                <h3 className="text-lg font-bold mb-3">বিক্রি প্রতি সপ্তাহে বাড়ছে</h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={REVENUE_7D}>
                      <defs>
                        <linearGradient id="nsRevFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.38} />
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="sales"
                        stroke="#10B981"
                        strokeWidth={3}
                        fill="url(#nsRevFill)"
                        animationDuration={Math.round(1350 * animScale)}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="ns-glass-card rounded-2xl p-5 flex flex-col items-center justify-between text-center">
                <div className="text-xs font-semibold text-slate-400 self-start">Weekly Goal (৳)</div>
                <div className="relative w-40 h-40 flex items-center justify-center my-2">
                  <svg viewBox="0 0 156 156" className="w-40 h-40 -rotate-90">
                    <defs>
                      <linearGradient id="nsGoalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10B981" />
                        <stop offset="100%" stopColor="#F59E0B" />
                      </linearGradient>
                    </defs>
                    <circle cx="78" cy="78" r="64" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="13" />
                    <motion.circle
                      cx="78"
                      cy="78"
                      r="64"
                      fill="none"
                      stroke="url(#nsGoalGrad)"
                      strokeWidth="13"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      initial={{ strokeDashoffset: ringCirc }}
                      animate={{ strokeDashoffset: ringOffset }}
                      transition={{ duration: 1.35 * animScale, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-extrabold font-mono">{pct}%</span>
                    <span className="text-[11px] font-mono text-emerald-400">৳{weeklySales.toLocaleString('en-IN')}</span>
                    <span className="text-[10px] text-slate-400">{weeklyOrders} orders</span>
                  </div>
                </div>
                <div className="w-full text-xs space-y-1 border-t border-slate-700/60 pt-3">
                  <div className="flex justify-between"><span className="text-slate-400">Target</span><b className="font-mono">৳{weeklyGoal.toLocaleString('en-IN')}</b></div>
                  <div className="flex justify-between"><span className="text-slate-400">Left to go</span><b className="font-mono text-amber-400">৳{leftToGo.toLocaleString('en-IN')}</b></div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'sales' && (
          <motion.div
            key="sales"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.55 * animScale }}
            className="ns-glass-card rounded-2xl p-5"
          >
            <div className="text-xs text-slate-400 mb-1">Orders per hour · সন্ধ্যা ৭টা–১০টা পিক</div>
            <h3 className="text-lg font-bold mb-4">Hourly Traffic &amp; Orders</h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={HOURLY_ORDERS}>
                  <XAxis dataKey="hour" stroke="#94A3B8" fontSize={11} interval={3} />
                  <Tooltip />
                  <Bar dataKey="orders" radius={[6, 6, 0, 0]} animationDuration={Math.round(950 * animScale)}>
                    {HOURLY_ORDERS.map((entry, idx) => (
                      <Cell key={idx} fill={entry.peak ? '#F59E0B' : '#10B981'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}

        {tab === 'trending' && (
          <motion.div
            key="trending"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.55 * animScale }}
            className="ns-glass-card rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Trending Products</h3>
              <button
                onClick={() => setSwapped((s) => !s)}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40"
              >
                ⇄ Animate Rank Swap
              </button>
            </div>
            {(swapped
              ? [
                  { id: '4', name: 'Mustard Seed Baby Pillow', growth: 212 },
                  { id: '1', name: 'Magnetic Bottle Warmer', growth: 168 },
                  { id: '2', name: 'Silicone Baby Feeding Set', growth: 142 },
                ]
              : [
                  { id: '1', name: 'Magnetic Bottle Warmer', growth: 168 },
                  { id: '2', name: 'Silicone Baby Feeding Set', growth: 142 },
                  { id: '4', name: 'Mustard Seed Baby Pillow', growth: 212 },
                ]
            ).map((item, idx) => (
              <motion.div
                key={item.id}
                layout
                transition={{ duration: 0.9 * animScale, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-700/50"
              >
                <div className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${idx === 0 ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-sm">{item.name}</span>
                </div>
                <span className="font-mono font-bold text-emerald-400">+{item.growth}%</span>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
