"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  Heart,
  Home,
  LayoutGrid,
  Package,
  User,
  Truck,
  ShieldCheck,
  RotateCcw,
  Banknote,
  X,
  Plus,
  Minus,
  Trash2,
  Star,
} from "lucide-react";
import { HeroAutoSlider, type HeroBanner } from "@/components/HeroAutoSlider";
import { completeFirebaseRedirectIfAny, signInCustomerWithGoogleFirebase } from "@/lib/firebase-client";
import { CustomerAuthPanel } from "@/components/CustomerAuthPanel";

const TOP_CATEGORIES = [
  { slug: "baby-care", name: "Baby Care", img: "/images/thermometer.jpg" },
  { slug: "baby-gear", name: "Baby Gear", img: "/images/carrier.jpg" },
  { slug: "mom-maternity", name: "Mom & Maternity", img: "/images/preg_pillow.jpg" },
  { slug: "lifestyle", name: "Lifestyle", img: "/images/coffee_mug.jpg" },
  { slug: "home-decor", name: "Home Decor", img: "/images/moon_lamp.jpg" },
  { slug: "home-essentials", name: "Home Essentials", img: "/images/org_box.jpg" },
  { slug: "combo-deals", name: "Combo Deals", img: "/images/tc203.jpg" },
  { slug: "gadgets", name: "Gadgets", img: "/images/speaker.jpg" },
  { slug: "offers", name: "Offers", img: "/images/sunset_lamp.jpg" },
];

const PRICE_CHIPS = [
  { key: "all", label: "সব দাম" },
  { key: "u300", label: "Under ৳300" },
  { key: "u500", label: "Under ৳500" },
  { key: "300_700", label: "৳300–700" },
  { key: "700_1500", label: "৳700–1500" },
  { key: "1500p", label: "৳1500+" },
  { key: "instock", label: "In stock only" },
  { key: "sale", label: "On sale" },
];

const NEED_CHIPS = [
  { label: "নবজাতকের যত্ন", cat: "baby-care" },
  { label: "মায়ের জন্য", cat: "mom-maternity" },
  { label: "কিচেন হ্যাকস", cat: "home-essentials" },
];

function getFlashCountdown() {
  const now = new Date();
  const dhaka = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
  const end = new Date(dhaka);
  end.setHours(23, 59, 59, 999);
  const diff = Math.max(0, Math.floor((end.getTime() - dhaka.getTime()) / 1000));
  const h = String(Math.floor(diff / 3600)).padStart(2, "0");
  const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
  const s = String(diff % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export default function StorefrontApp({
  initialProducts,
  initialBanners = [],
  initialReviews = [],
  isStaff = false,
}: {
  initialProducts: any[];
  initialBanners?: HeroBanner[];
  initialReviews?: any[];
  isStaff?: boolean;
}) {
  const router = useRouter();
  const productsRef = useRef<HTMLDivElement>(null);
  const categoriesRef = useRef<HTMLDivElement>(null);

  const [products] = useState<any[]>(initialProducts || []);
  const [activeCat, setActiveCat] = useState("all");
  const [priceChip, setPriceChip] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const [cart, setCart] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailProd, setDetailProd] = useState<any | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  const [customer, setCustomer] = useState<any | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState("");
  const [pendingCheckout, setPendingCheckout] = useState(false);

  const [couponInput, setCouponInput] = useState("");
  const [couponNote, setCouponNote] = useState("");
  const [countdown, setCountdown] = useState("05:42:08");
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nsbd_cart");
      if (saved) setCart(JSON.parse(saved));
      const wl = localStorage.getItem("nsbd_wishlist");
      if (wl) setWishlist(JSON.parse(wl));
    } catch {}
    completeFirebaseRedirectIfAny("customer")
      .then((c) => {
        if (c) setCustomer(c);
        else {
          fetch("/api/auth/customer-session")
            .then((r) => r.json())
            .then((d) => setCustomer(d.customer || null))
            .catch(() => {});
        }
      })
      .catch(() => {
        fetch("/api/auth/customer-session")
          .then((r) => r.json())
          .then((d) => setCustomer(d.customer || null))
          .catch(() => {});
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("nsbd_cart", JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem("nsbd_wishlist", JSON.stringify(wishlist));
    } catch {}
  }, [wishlist]);

  useEffect(() => {
    setCountdown(getFlashCountdown());
    const t = setInterval(() => setCountdown(getFlashCountdown()), 1000);
    return () => clearInterval(t);
  }, []);

  const scrollToProducts = () => {
    productsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectCategory = (slug: string) => {
    setActiveCat(slug);
    scrollToProducts();
  };

  const addToCart = (p: any, openDrawer = true) => {
    const img = p.images?.[0] || "/images/hero1.jpg";
    setCart((prev) => {
      const found = prev.find((i) => i.productId === p.id);
      if (found) {
        return prev.map((i) => (i.productId === p.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { productId: p.id, name: p.name, unitPrice: p.price, qty: 1, image: img }];
    });
    if (openDrawer) setDrawerOpen(true);
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const proceedToCheckout = () => {
    if (customer) {
      router.push("/checkout");
    } else {
      setPendingCheckout(true);
      setAuthErr("");
      setAuthModalOpen(true);
    }
  };

  const handleBuyNow = (p: any) => {
    addToCart(p, false);
    if (customer) {
      router.push("/checkout");
    } else {
      setPendingCheckout(true);
      setAuthErr("");
      setAuthModalOpen(true);
    }
  };

  const handleCustomerLogin = async () => {
    setAuthBusy(true);
    setAuthErr("");
    try {
      const c = await signInCustomerWithGoogleFirebase();
      setCustomer(c);
      setAuthModalOpen(false);
      if (pendingCheckout) {
        setPendingCheckout(false);
        router.push("/checkout");
      }
    } catch (e: any) {
      setAuthErr(e?.message || "লগইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setAuthBusy(false);
    }
  };

  const previewCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponNote("যাচাই হচ্ছে...");
    try {
      const res = await fetch(`/api/coupons?code=${encodeURIComponent(code)}&subtotal=${subtotal}`);
      const d = await res.json();
      if (res.ok && d.valid) setCouponNote(`ছাড়: ৳${d.discount}`);
      else setCouponNote(d.error || "কুপন কোডটি মেলেনি");
    } catch {
      setCouponNote("যাচাই করা যায়নি");
    }
  };

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q) ||
          p.category?.name?.toLowerCase().includes(q) ||
          (Array.isArray(p.tags) && p.tags.some((t: string) => String(t).toLowerCase().includes(q)))
      )
      .slice(0, 6);
  }, [products, query]);

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (activeCat !== "all") {
      if (activeCat === "offers") {
        list = list.filter((p) => (p.compareAtPrice || 0) > p.price);
      } else {
        list = list.filter((p) => p.category?.slug === activeCat);
      }
    }
    if (priceChip === "u300") list = list.filter((p) => p.price < 300);
    if (priceChip === "u500") list = list.filter((p) => p.price < 500);
    if (priceChip === "300_700") list = list.filter((p) => p.price >= 300 && p.price <= 700);
    if (priceChip === "700_1500") list = list.filter((p) => p.price > 700 && p.price <= 1500);
    if (priceChip === "1500p") list = list.filter((p) => p.price > 1500);
    if (priceChip === "instock") list = list.filter((p) => p.stock > 0);
    if (priceChip === "sale") list = list.filter((p) => (p.compareAtPrice || 0) > p.price);

    if (sortBy === "price_asc") list.sort((a, b) => a.price - b.price);
    if (sortBy === "price_desc") list.sort((a, b) => b.price - a.price);
    return list;
  }, [products, activeCat, priceChip, sortBy]);

  const cartCount = cart.reduce((s, c) => s + c.qty, 0);
  const subtotal = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);

  const avgRating = useMemo(() => {
    if (!initialReviews.length) return "4.9";
    const sum = initialReviews.reduce((s, r) => s + Number(r.rating || 5), 0);
    return (sum / initialReviews.length).toFixed(1);
  }, [initialReviews]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] pb-20 md:pb-8">
      {/* CLEAN SINGLE-ROW STICKY MOBILE HEADER (NO TOP ANNOUNCEMENT BAR) */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E7E5E4]">
        <div className="max-w-6xl mx-auto px-3 py-2.5 flex items-center gap-2">
          <Link href="/" className="flex items-center gap-1.5 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-[#9A5B25] text-white font-bold text-sm flex items-center justify-center">
              N
            </span>
            <span className="font-bold text-[13px] sm:text-base whitespace-nowrap text-[#1C1917]">
              Nahid Shopping Bd
            </span>
          </Link>

          <div className="relative flex-1 min-w-0">
            <div className="flex items-center h-9 rounded-full border border-[#E7E5E4] bg-[#FAF9F6] pl-3 pr-1">
              <input
                value={query}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="সার্চ করুন"
                className="w-full bg-transparent text-xs outline-none min-w-0"
              />
              <button
                type="button"
                aria-label="Search"
                className="w-7 h-7 rounded-full bg-[#1C1917] text-white flex items-center justify-center shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </div>

            {searchFocused && query.trim() && (
              <div className="absolute left-0 right-0 top-10 bg-white border border-[#E7E5E4] rounded-2xl shadow-xl z-50 overflow-hidden">
                {searchMatches.length === 0 ? (
                  <div className="p-3 text-xs text-[#57534E]">কোনো পণ্য পাওয়া যায়নি</div>
                ) : (
                  searchMatches.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setDetailProd(p);
                        setActiveImgIdx(0);
                        setQuery("");
                      }}
                      className="w-full flex items-center gap-2.5 p-2.5 hover:bg-[#FAF9F6] text-left border-b border-[#F5F5F4] last:border-0"
                    >
                      <img
                        src={p.images?.[0] || "/images/hero1.jpg"}
                        alt={p.name}
                        className="w-9 h-9 rounded-lg object-cover shrink-0 bg-stone-100"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium truncate">{p.name}</div>
                        <div className="text-[11px] font-bold price">৳{p.price}</div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {isStaff && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center px-2.5 h-9 rounded-xl bg-[#1C1917] text-white text-[11px] font-semibold shrink-0"
            >
              Admin Panel
            </Link>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Cart"
            className="relative h-9 px-2.5 rounded-xl border border-[#E7E5E4] bg-white flex items-center justify-center shrink-0"
          >
            <ShoppingCart className="w-4 h-4" />
            <span className="ml-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E11D48] text-white text-[10px] font-bold flex items-center justify-center price">
              {cartCount}
            </span>
          </button>
        </div>

        {/* HORIZONTAL SCROLLABLE CATEGORY TABS */}
        <nav className="max-w-6xl mx-auto px-3 pb-2 overflow-x-auto flex items-center gap-4 text-[12px] font-medium whitespace-nowrap border-t border-[#F5F5F4] pt-2">
          {TOP_CATEGORIES.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => selectCategory(c.slug)}
              className={`shrink-0 transition ${
                activeCat === c.slug ? "text-[#9A5B25] font-bold" : "text-[#44403C]"
              }`}
            >
              {c.name}
            </button>
          ))}
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-3 pt-4 space-y-6">
        {/* HERO AUTO SLIDER */}
        <HeroAutoSlider
          initialBanners={initialBanners}
          onSelectCategory={selectCategory}
          onShopNow={scrollToProducts}
        />

        {/* SUBTLE 4-ITEM TRUST STRIP */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { icon: Banknote, title: "Cash on Delivery", sub: "পণ্য দেখে পেমেন্ট" },
            { icon: Truck, title: "Fast BD Delivery", sub: "ঢাকায় ১–২ দিন" },
            { icon: ShieldCheck, title: "Authentic Quality", sub: "বাছাইকৃত পণ্য" },
            { icon: RotateCcw, title: "Easy Return", sub: "৩ দিনের রিটার্ন" },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white border border-[#E7E5E4] rounded-xl p-2.5 flex items-center gap-2"
            >
              <item.icon className="w-4 h-4 text-[#9A5B25] shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold truncate">{item.title}</div>
                <div className="text-[10px] text-[#78716C] truncate">{item.sub}</div>
              </div>
            </div>
          ))}
        </section>

        {/* TOP CATEGORIES 3x3 GRID + 3 SHORTCUTS */}
        <section ref={categoriesRef} className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold">Top Categories</h2>
            <button
              type="button"
              onClick={() => selectCategory("all")}
              className="text-xs font-semibold text-[#C26D1F]"
            >
              সব পণ্য দেখুন →
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-9">
            {TOP_CATEGORIES.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => selectCategory(c.slug)}
                className="bg-white border border-[#E7E5E4] rounded-2xl p-2 flex flex-col items-center gap-1.5 hover:border-[#9A5B25] transition"
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden bg-[#F5F5F4]">
                  <img
                    src={c.img}
                    alt={c.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[11px] font-semibold text-center leading-tight line-clamp-2">
                  {c.name}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Best Sellers", action: () => { setActiveCat("all"); setPriceChip("all"); scrollToProducts(); } },
              { label: "New Arrivals", action: () => { setActiveCat("all"); setSortBy("featured"); scrollToProducts(); } },
              { label: "Under ৳500", action: () => { setActiveCat("all"); setPriceChip("u500"); scrollToProducts(); } },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={s.action}
                className="bg-white border border-[#E7E5E4] rounded-xl py-2.5 px-2 text-[11px] font-bold hover:border-[#9A5B25] transition"
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>

        {/* FLASH SALE COUNTDOWN BAR */}
        <section className="rounded-2xl bg-gradient-to-r from-[#BE123C] via-[#EA580C] to-[#C26D1F] text-white p-4 space-y-2 shadow-sm">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/20">
              FLASH SALE · ASIA/DHAKA
            </span>
            <span className="text-xs font-semibold">সীমিত সময়ের বিশেষ ছাড় চলছে</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-white/90">শেষ হতে বাকি:</span>
            <span className="px-2.5 py-1 rounded-lg bg-black/30 font-bold price tracking-wider">
              {countdown}
            </span>
          </div>
        </section>

        {/* SHOP BY NEED */}
        <section className="bg-white border border-[#E7E5E4] rounded-2xl p-3 space-y-2">
          <div className="text-[11px] font-semibold text-[#78716C] uppercase">
            SHOP BY NEED (প্রয়োজন অনুযায়ী খুঁজুন)
          </div>
          <div className="flex flex-wrap gap-2">
            {NEED_CHIPS.map((n) => (
              <button
                key={n.label}
                type="button"
                onClick={() => selectCategory(n.cat)}
                className="px-3.5 py-1.5 rounded-full border border-[#E7E5E4] bg-[#FAF9F6] text-xs font-semibold hover:border-[#9A5B25]"
              >
                {n.label}
              </button>
            ))}
          </div>
        </section>

        {/* ALL PRODUCTS CONTROLS */}
        <section ref={productsRef} className="space-y-3 scroll-mt-28">
          <div className="text-[11px] text-[#78716C]">Home / All Products</div>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold">All Products</h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 price">
                {filteredProducts.length} products
              </span>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-9 px-3 rounded-xl border border-[#E7E5E4] bg-white text-xs font-medium"
            >
              <option value="featured">Sort by: F
