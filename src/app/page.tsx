import { prisma } from "@/lib/prisma";
import { getCurrentStaff } from "@/lib/auth";
import StorefrontApp from "@/components/StorefrontApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [rawProducts, banners, reviews, staff] = await Promise.all([
    prisma.product.findMany({
      where: { visible: true },
      select: {
        id: true,
        sku: true,
        slug: true,
        name: true,
        shortDesc: true,
        fullDesc: true,
        price: true,
        compareAtPrice: true,
        stock: true,
        displayLevel: true,
        tags: true,
        images: true,
        category: { select: { slug: true, name: true } },
      },
      orderBy: [{ displayLevel: "asc" }, { createdAt: "desc" }],
    }),
    prisma.banner
      .findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }] })
      .catch(() => []),
    prisma.review
      .findMany({
        where: { status: "PUBLISHED" },
        select: {
          id: true,
          authorName: true,
          rating: true,
          body: true,
          reply: true,
          photos: true,
          createdAt: true,
          product: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 12,
      })
      .catch(() => []),
    getCurrentStaff(),
  ]);

  // STRICT ADMIN VISIBILITY: only active whitelisted staff get isStaff = true
  const isStaff = Boolean(
    staff && ["Administrator", "Admin", "Moderator"].includes(staff.role)
  );

  return (
    <StorefrontApp
      initialProducts={rawProducts}
      initialBanners={banners}
      initialReviews={reviews}
      isStaff={isStaff}
    />
  );
}
