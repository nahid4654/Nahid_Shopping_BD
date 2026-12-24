import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nahid Shopping Bd — Smart Living & Everyday Essentials",
  description: "সারা দেশে ক্যাশ অন ডেলিভারি। ঢাকা ৮০ টাকা, সাব-আর্ব ১০০ টাকা, ঢাকার বাইরে ১৩০ টাকা।",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="antialiased bg-[#FAF9F6] text-[#1C1917]"
        style={{ fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif" }}
      >
        {children}
      </body>
    </html>
  );
}
