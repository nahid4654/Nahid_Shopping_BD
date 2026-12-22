"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type HeroBanner = {
  id: string;
  title: string;
  badge?: string | null;
  subtitle?: string | null;
  ctaText?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  targetType: string;
  targetValue?: string | null;
  sortOrder: number;
  active: boolean;
};

const DEFAULT_HERO_BANNERS: HeroBanner[] = [
  {
    id: "hero-smart-living",
    title: "Smart Living & Stylish Gifting",
    badge: "নতুন কালেকশন · ২০২৬",
    subtitle: "ঘর সাজানো, গ্যাজেট ও বেবি কেয়ারের বাছাইকৃত পণ্য—সারা দেশে ক্যাশ অন ডেলিভারি।",
    ctaText: "এখনই কিনুন →",
    imageUrl: "/images/hero1.jpg",
    targetType: "Category",
    targetValue: "all",
    sortOrder: 1,
    active: true,
  },
  {
    id: "hero-offers",
    title: "হোম ডেকর ও কিচেন এসেনশিয়ালস",
    badge: "সীমিত সময়ের ছাড়",
    subtitle: "দৈনন্দিন ঘর গোছানোর দরকারি সব পণ্য এক জায়গায়, দ্রুত ডেলিভারিসহ।",
    ctaText: "অফার দেখুন",
    imageUrl: "/images/moon_lamp.jpg",
    targetType: "Category",
    targetValue: "offers",
    sortOrder: 2,
    active: true,
  },
];

export function HeroAutoSlider({
  initialBanners,
  onSelectCategory,
  onShopNow,
}: {
  initialBanners?: HeroBanner[];
  onSelectCategory?: (slug: string) => void;
  onShopNow?: () => void;
}) {
  const router = useRouter();
  const [banners, setBanners] = useState<HeroBanner[]>(
    initialBanners && initialBanners.length > 0 ? initialBanners : DEFAULT_HERO_BANNERS
  );
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq) {
      setReducedMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.("change", handler);
      return () => mq.removeEventListener?.("change", handler);
    }
  }, []);

  useEffect(() => {
    if (initialBanners && initialBanners.length > 0) return;
    fetch("/api/banners")
      .then((r) => r.json())
      .then((data) => {
        const list = Array.isArray(data?.banners)
          ? data.banners.filter((b: HeroBanner) => b.active)
          : [];
        if (list.length > 0) setBanners(list);
      })
      .catch(() => {});
  }, [initialBanners]);

  useEffect(() => {
    if (banners.length <= 1 || paused || reducedMotion) return;
    const timer = setInterval(() => setIndex((prev) => (prev + 1) % banners.length), 5000);
    return () => clearInterval(timer);
  }, [banners.length, paused, reducedMotion]);

  const handleNavigate = (b: HeroBanner) => {
    const val = (b.targetValue || "").trim();
    if (b.targetType === "Product" && val) {
      router.push(`/product/${encodeURIComponent(val)}`);
      return;
    }
    if (b.targetType === "Category") {
      onSelectCategory?.(val || "all");
      return;
    }
    if ((b.targetType === "Custom Link" || b.targetType === "Other") && val) {
      if (val.startsWith("/") && !val.startsWith("//")) router.push(val);
      else if (val.startsWith("https://")) window.open(val, "_blank", "noopener,noreferrer");
      return;
    }
    onShopNow?.();
  };

  return (
    <section
      aria-label="হিরো ব্যানার"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        setPaused(true);
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        const end = e.changedTouches[0]?.clientX ?? null;
        if (start !== null && end !== null && banners.length > 1) {
          const diff = start - end;
          if (Math.abs(diff) > 40) {
            setIndex((prev) =>
              diff > 0 ? (prev + 1) % banners.length : (prev - 1 + banners.length) % banners.length
            );
          }
        }
        touchStartX.current = null;
        setPaused(false);
      }}
      className="relative w-full overflow-hidden rounded-[22px] bg-[#2C241E] aspect-[4/3] sm:aspect-[16/7] max-h-[380px] select-none shadow-sm"
    >
      {banners.map((b, i) => {
        const isActive = i === index;
        return (
          <div
            key={b.id}
            style={{
              opacity: isActive ? 1 : 0,
              transform: reducedMotion ? "none" : isActive ? "scale(1)" : "scale(1.04)",
              transition: reducedMotion ? "none" : "opacity 1.1s ease-out, transform 1.1s ease-out",
              pointerEvents: isActive ? "auto" : "none",
            }}
            className="absolute inset-0"
          >
            <img
              src={b.imageUrl || "/images/hero1.jpg"}
              alt={b.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/15 flex items-center">
              <div className="p-5 sm:p-10 max-w-lg space-y-2.5 text-white">
                {b.badge && (
                  <span className="inline-block text-[11px] font-semibold px-3 py-1 rounded-full bg-[#C26D1F] text-white">
                    {b.badge}
                  </span>
                )}
                <h1 className="font-hero-serif text-[22px] sm:text-4xl font-bold leading-snug tracking-normal">
                  {b.title}
                </h1>
                {b.subtitle && (
                  <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                    {b.subtitle}
                  </p>
                )}
                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => (onShopNow ? onShopNow() : handleNavigate(b))}
                    className="px-4 py-2.5 rounded-xl bg-white text-[#1C1917] text-xs font-bold hover:bg-stone-100 transition"
                  >
                    {b.ctaText || "এখনই কিনুন →"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectCategory?.("offers")}
                    className="px-4 py-2.5 rounded-xl bg-black/45 text-white border border-white/25 text-xs font-semibold backdrop-blur-sm hover:bg-black/60 transition"
                  >
                    অফার দেখুন
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {banners.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              aria-label={`স্লাইড ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-5 bg-white" : "w-1.5 bg-white/55"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
