'use client';
import React, { createContext, useContext, useEffect, useState } from 'react';

export type AdminTheme = 'dark' | 'light';
export type AdminAnimSpeed = 'smooth' | 'fast' | 'off';

interface AdminThemeState {
  theme: AdminTheme;
  animSpeed: AdminAnimSpeed;
  weeklyGoal: number;
  animScale: number;
  setTheme: (t: AdminTheme) => void;
  setAnimSpeed: (s: AdminAnimSpeed) => void;
  setWeeklyGoal: (g: number) => void;
}

const Ctx = createContext<AdminThemeState | null>(null);

export function AdminThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<AdminTheme>('dark');
  const [animSpeed, setAnimSpeed] = useState<AdminAnimSpeed>('smooth');
  const [weeklyGoal, setWeeklyGoal] = useState<number>(250000);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('ns_admin_theme') as AdminTheme | null;
      const savedAnim = localStorage.getItem('ns_admin_anim') as AdminAnimSpeed | null;
      const savedGoal = Number(localStorage.getItem('ns_weekly_goal'));
      if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme);
      if (savedAnim === 'smooth' || savedAnim === 'fast' || savedAnim === 'off') setAnimSpeed(savedAnim);
      if (savedGoal >= 10000) setWeeklyGoal(savedGoal);
    } catch {}
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const animScale = reduced || animSpeed === 'off' ? 0 : animSpeed === 'fast' ? 0.4 : 1;

  return (
    <Ctx.Provider
      value={{
        theme,
        animSpeed,
        weeklyGoal,
        animScale,
        setTheme: (t) => {
          setTheme(t);
          try { localStorage.setItem('ns_admin_theme', t); } catch {}
        },
        setAnimSpeed: (s) => {
          setAnimSpeed(s);
          try { localStorage.setItem('ns_admin_anim', s); } catch {}
        },
        setWeeklyGoal: (g) => {
          const val = Math.max(10000, g);
          setWeeklyGoal(val);
          try { localStorage.setItem('ns_weekly_goal', String(val)); } catch {}
        },
      }}
    >
      <div className={theme === 'light' ? 'admin-theme-light min-h-screen' : 'admin-theme-dark min-h-screen'}>
        {children}
      </div>
    </Ctx.Provider>
  );
}

export function useAdminTheme() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAdminTheme must be used inside AdminThemeProvider');
  return v;
}
