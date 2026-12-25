"use client";

import React, { useState, useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Home, LayoutGrid, Package, ShoppingCart, User } from "lucide-react";

type NavKey = "home" | "categories" | "track" | "cart" | "account";

interface Particle {
  id: number;
  x: string;
  y: string;
  delay: string;
}

interface SpringBottomNavProps {
  cartCount: number;
  onCategoriesClick: () => void;
  onCartClick: () => void;
}

const PARTICLE_COUNT = 10;

export function SpringBottomNav({
  cartCount,
  onCategoriesClick,
  onCartClick,
}: SpringBottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const initialTab: NavKey = pathname?.startsWith("/track")
    ? "track"
    : pathname?.startsWith("/account")
    ? "account"
    : "home";

  const [active, setActive] = useState<NavKey>(initialTab);
  const [animating, setAnimating] = useState<NavKey | null>(null);
  const [splashing, setSplashing] = useState<NavKey | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const burstIdRef = useRef(0);

  useEffect(() => {
    setActive(
      pathname?.startsWith("/track")
        ? "track"
        : pathname?.startsWith("/account")
        ? "account"
        : "home"
    );
  }, [pathname]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  function schedule(fn: () => void, ms: number) {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
  }

  function triggerSpring(key: NavKey, afterAction?: () => void) {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    setActive(key);
    setAnimating(null);
    setSplashing(null);
    setParticles([]);

    requestAnimationFrame(() => {
      setAnimating(key);

      schedule(() => {
        burstIdRef.current += 1;
        const baseId = burstIdRef.current * 100;
        const nextParticles: Particle[] = Array.from(
          { length: PARTICLE_COUNT },
          (_, i) => {
            const angle = (Math.PI * 2 * i) / PARTICLE_COUNT;
            const dist = 20 + Math.random() * 14;
            return {
              id: baseId + i,
              x: `${Math.cos(angle) * dist}px`,
              y: `${-6 - Math.random() * 18}px`,
              delay: `${Math.round(Math.random() * 45)}ms`,
            };
          }
        );

        setSplashing(key);
        setParticles(nextParticles);

        schedule(() => {
          setSplashing(null);
          setParticles([]);
        }, 650);
      }, 460);

      schedule(() => {
        setAnimating(null);
      }, 860);
    });

    if (afterAction) {
      schedule(afterAction, 260);
    }
  }

  const items: {
    key: NavKey;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    onPress: () => void;
  }[] = [
    {
      key: "home",
      label: "Home",
      icon: <Home className="w-5 h-5" />,
      onPress: () => {
        if (pathname === "/") {
          triggerSpring("home", () =>
            window.scrollTo({ top: 0, behavior: "smooth" })
          );
        } else {
          triggerSpring("home", () => router.push("/"));
        }
      },
    },
    {
      key: "categories",
      label: "Categories",
      icon: <LayoutGrid className="w-5 h-5" />,
      onPress: () => triggerSpring("categories", onCategoriesClick),
    },
    {
      key: "track",
      label: "Track",
      icon: <Package className="w-5 h-5" />,
      onPress: () =>
        triggerSpring("track", () => {
          if (pathname !== "/track") router.push("/track");
        }),
    },
    {
      key: "cart",
      label: "Cart",
      icon: <ShoppingCart className="w-5 h-5" />,
      badge: cartCount > 0 ? cartCount : undefined,
      onPress: () => triggerSpring("cart", onCartClick),
    },
    {
      key: "account",
      label: "Account",
      icon: <User className="w-5 h-5" />,
      onPress: () =>
        triggerSpring("account", () => {
          if (pathname !== "/account") router.push("/account");
        }),
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E7E5E4] shadow-[0_-8px_28px_rgba(28,25,23,0.06)] grid grid-cols-5 h-16 px-1"
    >
      {items.map((item) => {
        const isActive = active === item.key;
        const isLaunching = animating === item.key;
        const isSplashing = splashing === item.key;

        return (
          <button
            key={item.key}
            type="button"
            onClick={item.onPress}
            aria-label={item.label}
            className={`ns-nav-btn relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium select-none ${
              isActive ? "text-[#C26D1F]" : "text-[#78716C]"
            }`}
          >
            <span className="relative flex items-center justify-center w-9 h-7">
              <span
                className={`ns-nav-icon relative z-10 inline-flex items-center justify-center ${
                  isLaunching ? "ns-spring-launch" : ""
                } ${isActive ? "ns-nav-icon-active" : ""}`}
              >
                {item.icon}
              </span>

              {item.badge !== undefined && (
                <span className="absolute -top-1 -right-0.5 z-20 min-w-[16px] h-4 px-1 rounded-full bg-[#E11D48] text-white text-[9px] font-bold flex items-center justify-center price">
                  {item.badge}
                </span>
              )}

              {isSplashing && (
                <>
                  <span className="ns-nav-splash" aria-hidden="true" />
                  {particles.map((p) => (
                    <i
                      key={p.id}
                      aria-hidden="true"
                      className="ns-nav-particle"
                      style={
                        {
                          "--x": p.x,
                          "--y": p.y,
                          animationDelay: p.delay,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </>
              )}
            </span>

            <span className="leading-none">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
