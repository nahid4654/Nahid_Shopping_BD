import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function AdsPageRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ad = await prisma.adsPage.findFirst({ where: { slug, isLive: true } });
  if (!ad) notFound();

  const products = await prisma.product.findMany({
    where: {
      visible: true,
      OR: [
        { id: { in: ad.handPickedIds } },
        { category: { slug: { in: ad.categorySlugs } } },
      ],
    },
    include: { category: true },
  });

  // Hand-picked products shown first (PDF Page 31)
  products.sort((a, b) => {
    const ah = ad.handPickedIds.includes(a.id) ? 0 : 1;
    const bh = ad.handPickedIds.includes(b.id) ? 0 : 1;
    return ah - bh;
  });

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px" }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>{ad.title}</h1>
      {ad.subtitle && <p style={{ color: "#57534E", marginTop: 6 }}>{ad.subtitle}</p>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16, marginTop: 20 }}>
        {products.map((p) => (
          <div key={p.id} style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: 14, padding: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginTop: 6 }}>৳{p.price}</div>
            <Link href="/checkout" style={{ display: "inline-block", marginTop: 10, fontSize: 12, color: "#B45309", fontWeight: 700 }}>Buy now →</Link>
          </div>
        ))}
      </div>
    </main>
  );
}
