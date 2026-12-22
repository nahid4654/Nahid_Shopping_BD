import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function LandingPageRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lp = await prisma.landingPage.findFirst({ where: { slug, isLive: true } });
  if (!lp) notFound();

  const sections = (Array.isArray(lp.sectionsJson) ? lp.sectionsJson : []) as Array<{ id: string; shown: boolean }>;

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "24px 16px" }}>
      {lp.offerBadge && (
        <div style={{ background: "#BE123C", color: "#fff", textAlign: "center", padding: "8px 16px", borderRadius: "12px 12px 0 0", fontSize: 13, fontWeight: 700 }}>
          {lp.offerBadge}
        </div>
      )}
      <div style={{ background: "#fff", border: "1px solid #E2E0DA", borderRadius: lp.offerBadge ? "0 0 16px 16px" : 16, padding: 24 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>{lp.headline}</h1>
        {lp.subheadline && <p style={{ color: "#57534E", marginTop: 8 }}>{lp.subheadline}</p>}
        {lp.shortPoints?.length > 0 && (
          <ul style={{ paddingLeft: 18, fontSize: 14 }}>
            {lp.shortPoints.map((pt, i) => <li key={i}>{pt}</li>)}
          </ul>
        )}
        <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
          {sections.filter((s) => s.shown).map((s) => (
            <div key={s.id} style={{ padding: 12, background: "#FAF9F6", border: "1px solid #E2E0DA", borderRadius: 10, fontSize: 13 }}>
              Section: <b>{s.id}</b>
            </div>
          ))}
        </div>
        <Link href="/checkout" style={{ display: "inline-block", marginTop: 20, padding: "12px 24px", borderRadius: 10, background: "#BE123C", color: "#fff", textDecoration: "none", fontWeight: 700 }}>
          {lp.buttonText || "Order now"} →
        </Link>
      </div>
    </main>
  );
}
