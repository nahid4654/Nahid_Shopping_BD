import "./globals.css";
import type { Metadata } from "next";
import { Hind_Siliguri, Plus_Jakarta_Sans, Noto_Serif_Bengali } from "next/font/google";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind",
  display: "swap",
});

// Optional editorial serif font for hero & promo headings
const notoSerifBn = Noto_Serif_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-serif-bn",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nahid Shopping Bd — Smart Living & Everyday Essentials",
  description: "সারা দেশে ক্যাশ অন ডেলিভারি। ঢাকা ৮০ টাকা, সাব-আর্ব ১০০ টাকা, ঢাকার বাইরে ১৩০ টাকা।",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="bn"
      className={`${plusJakarta.variable} ${hindSiliguri.variable} ${notoSerifBn.variable}`}
    >
      <body className="antialiased bg-[#FAF9F6] text-[#1C1917]">
        {children}
      </body>
    </html>
  );
}
