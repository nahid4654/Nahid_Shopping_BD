import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  if (!q) return NextResponse.json({ results: [] });

  const dict = await prisma.banglishKeyword.findMany();
  const terms = new Set<string>([q]);
  for (const row of dict) {
    const inputs = row.userInput.toLowerCase().split(",").map((s) => s.trim());
    if (inputs.some((i) => i.includes(q) || q.includes(i))) {
      terms.add(row.matchWord.toLowerCase());
    }
  }

  const orClauses = Array.from(terms).flatMap((t) => [
    { name: { contains: t, mode: "insensitive" as const } },
    { sku: { contains: t, mode: "insensitive" as const } },
    { tags: { has: t } },
  ]);

  const results = await prisma.product.findMany({
    where: { visible: true, OR: orClauses },
    take: 10,
  });

  if (results.length === 0) {
    await prisma.noResultSearch.upsert({
      where: { query: q },
      update: { hitCount: { increment: 1 } },
      create: { query: q, hitCount: 1 },
    });
  }

  return NextResponse.json({ query: q, resolvedTerms: Array.from(terms), results });
}
