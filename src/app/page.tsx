import { prisma } from "@/lib/prisma";
import StorefrontApp from "@/components/StorefrontApp";

export const dynamic = "force-dynamic";
export default async function HomePage() {
  const products = await prisma.product.findMany({
    where: { visible: true },
    include: { category: true },
    orderBy: [{ displayLevel: "asc" }, { createdAt: "desc" }],
  });
  return <StorefrontApp initialProducts={products} />;
}
