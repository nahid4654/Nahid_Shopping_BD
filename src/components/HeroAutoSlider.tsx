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

const FALLBACK_BANNER: HeroBanner = {
  id: "default-hero",
  title: "প্রতিদিনের প্রয়োজনীয় পণ্য, সহজে ঘরে পৌঁছে যাক",
  badge: "নতুন কালেকশন",
  subtitle: "সারা দেশে ক্যাশ অন ডেলিভারি। ঢাকায় ৮০ টাকা, সাব-আর্ব ১০০ টাকা, বাইরে ১৩০ টাকা।",
  ctaText: "সব পণ্য দেখুন",
  imageUrl: "",
  targetType: "Category",
  targetValue: "all",
  sortOrder: 1,
  active: true,
};

export function HeroAutoSlider({
  onSelectCategory,
}: {
  onSelectCategory?: (slug: string) => void;
}) {
  const router = useRouter();
  const [banners, setBanners] = useState<HeroBanner[]>([FALLBACK_BANNER]);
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
    let alive = true;
    fetch("/api/banners")
      .then((r) => r.json())
      .then((data) => {
        if (!alive) return;
        const list = Array.isArray(data?.banners)
          ? data.banners.filter((b: HeroBanner) => b.active)
          : [];
        if (list.length > 0) setBanners(list);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (banners.length <= 1 || paused || reducedMotion) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length, paused, reducedMotion]);

  const handleNavigate = (b: HeroBanner) => {
    const val = (b.targetValue || "").trim();
    if (b.targetType === "Product" && val) {
      router.push(`/product/${encodeURIComponent(val)}`);
      return;
    }
    if (b.targetType === "Category") {
      if (onSelectCategory) onSelectCategory(val || "all");
      return;
    }
    if ((b.targetType === "Custom Link" || b.targetType === "Other") && val) {
      if (val.startsWith("/") && !val.startsWith("//")) {
        router.push(val);
      } else if (val.startsWith("https://")) {
        window.open(val, "_blank", "noopener,noreferrer");
      }
      return;
    }
    if (onSelectCategory) onSelectCategory("all");
  };

  const onTouchStart = (e: React.TouchEvent) => {
    setPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX ?? null;
    if (start !== null && end !== null && banners.length > 1) {
      const diff = start - end;
      if (Math.abs(diff) > 40) {
        setIndex((prev) =>
          diff > 0
            ? (prev + 1) % banners.length
            : (prev - 1 + banners.length) % banners.length
        );
      }
    }
    touchStartX.current = null;
    setPaused(false);
  };

  const transitionStyle = reducedMotion
    ? "none"
    : "opacity 1.1s ease-out, transform 1.1s ease-out";

  return (
    <section
      aria-label="হিরো ব্যানার"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative w-full overflow-hidden rounded-2xl bg-[#111827] aspect-[16/9] max-h-[460px] select-none"
    >
      {banners.map((b, i) => {
        const isActive = i === index;
        return (
          <div
            key={b.id}
            onClick={() => handleNavigate(b)}
            style={{
              opacity: isActive ? 1 : 0,
              transform: reducedMotion ? "none" : isActive ? "scale(1)" : "scale(1.04)",
              transition: transitionStyle,
              pointerEvents: isActive ? "auto" : "none",
            }}
            className="absolute inset-0 cursor-pointer"
          >
            {b.imageUrl ? (
              <picture>
                {b.mobileImageUrl && (
                  <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />
                )}
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  className="w-full h-full object-cover"
                />
              </picture>
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#064E3B]" />
            )}

            {/* Subtle dark gradient overlay for crisp text legibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent flex items-end">
              <div className="p-5 sm:p-10 max-w-xl space-y-2.5 text-white">
                {b.badge && (
                  <span className="inline-block text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20">
                    {b.badge}
                  </span>
                )}
                <h2 className="font-hero-serif text-2xl sm:text-4xl font-semibold leading-tight">
                  {b.title}
                </h2>
                {b.subtitle && (
                  <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                    {b.subtitle}
                  </p>
                )}
                {b.ctaText && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNavigate(b);
                    }}
                    className="mt-2 inline-flex items-center px-5 py-2.5 rounded-xl bg-white text-[#1C1917] text-xs sm:text-sm font-semibold hover:bg-stone-100 transition"
                  >
                    {b.ctaText}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Clickable dot indicators */}
      {banners.length > 1 && (
        <div className="absolute bottom-4 right-5 z-10 flex items-center gap-2">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              aria-label={`ব্যানার ${i + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                setIndex(i);
              }}
              className={`h-2 rounded-full transition-all ${
                i === index ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
