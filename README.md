# Nahid Shopping Bd — Backend & Database Blueprint Package

এই প্যাকেজটিতে ৫২ পৃষ্ঠার ব্লুপ্রিন্ট অনুযায়ী সম্পূর্ণ ব্যাকএন্ড ও ডাটাবেস আর্কিটেকচার দেওয়া হয়েছে:

- `prisma/schema.prisma` — PostgreSQL + Prisma স্কিমা (Orders, Products, Variants, Customers, Incomplete, Trash 30d, Landing Pages, Ads Pages, Banners, Coupons, Reviews, Banglish Search, P&L Expenses, Fake Order Protection, Staff Roles, Backups)।
- `src/lib/business-logic.ts` — নিট লাভ (`CM10042` ফর্মুলা), অটো মার্জিন, স্টক ভেলোসিটি ও রিঅর্ডার হিসাব, ৩-স্তরের ফ্রড চেক ভার্ডিক্ট এবং ৪টি বাংলা SMS টেমপ্লেট।
- `src/lib/integrations.ts` — Steadfast Courier API, Telegram Bot অ্যালার্ট, Bangla SMS Gateway এবং Cloudflare Turnstile ইন্টিগ্রেশন ক্লায়েন্ট।
- `next.config.mjs` — PDF পৃষ্ঠা ৪৬-এর ৮টি WordPress ৩০১ রিডাইরেক্ট ম্যাপিং।
- `scripts/nightly-backup.sh` — প্রতিদিন রাত ৩:৩০ অটো ব্যাকআপ ও ৩০ দিন রিটেনশন স্ক্রিপ্ট।
- `.env.example` — প্রয়োজনীয় সব API কী ও এনভায়রনমেন্ট ভ্যারিয়েবলের তালিকা।

## চালু করার ধাপ
1. `.env.example` ফাইলটি কপি করে `.env` বানান এবং আপনার আসল API কী ও `DATABASE_URL` বসান।
2. `npx prisma generate && npx prisma db push` চালিয়ে ডাটাবেস টেবিল তৈরি করুন।
3. `crontab -e` দিয়ে `30 3 * * * /path/to/scripts/nightly-backup.sh` সেট করুন।


## v12 Upgrades Included
- **Hybrid Glass Dark Mode (`src/app/admin/glass-theme.css`)**: Midnight Slate (`#0B1220`) + Emerald (`#10B981`) & Warm Gold (`#F59E0B`), lightweight `backdrop-filter: blur(12px)` on Login / Dashboard / P&L cards, dark-solid tables & editors (`#111827`), `Clean Light Mode (#F8F7F4)` toggle, `Animation: Smooth / Fast / Off` + `prefers-reduced-motion`, crisp B&W `@media print`.
- **Animated Pulse Dashboard (`src/components/admin/PulseDashboard.tsx`)**: Built with **Tailwind CSS + Framer Motion + Recharts**, `Overview | Sales | Trending` tabs, KPI count-up (`1.1s`), glowing 7-day line chart (`1.35s`), editable **Weekly Goal ring (`৳2,50,000` default)**, hourly gradient bar chart (`0.95s`), and rank-swap Trending section.
- **Invite-Only Gmail Whitelist & 3-Role RBAC (`src/lib/admin-auth.ts`, `/api/staff/whitelist`, `/admin/login`)**: Public Sign-Up disabled, `OWNER_ADMIN_EMAIL` seed, `ADMIN_BASE_PATH` secret path support, `Administrator / Admin / Moderator` permission locks, and 1-click Suspend (Owner protected).
- **bKash / Nagad Partial & Full Payment (`/api/payments/initiate`, `PaymentTransaction` model)**: Computes `advancePaid` & `codDue` server-side so couriers only collect remaining COD.


## v13 Luxury UX & Automation Upgrades
- **Storefront Luxury Clean-Up**: 60% large zoomable product photos, "Story & Transparency" 3-bullet breakdown, direct human `WhatsApp Clienteling`, `Guest Checkout`, and `"Because you viewed…"` recommendations.
- **Smart "If → Then" Automation (`src/lib/automation-rules.ts`, `/api/automation`)**: Auto VIP tag + Telegram alert (`>= ৳5,000`), Restock notification (`stock <= 5`), Loyal Buyer badge (`>= 3 orders`).
- **Phase 2/3 Schema Ready**: `CampaignSchedule` (Launchpad-style festival scheduler) and `WholesaleTier` (future B2B/dealer pricing).
