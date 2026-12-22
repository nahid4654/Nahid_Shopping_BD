// Nahid Shopping Bd — Full Seed (9 Categories + 180 Products + 197 Banglish Words + Coupon + Admin)
import { PrismaClient } from "@prisma/client";
import banglishWords from "../src/data/banglish-197.json";
import sampleProducts from "../src/data/products-180.json";
import { hashPassword } from "../src/lib/auth";

const prisma = new PrismaClient();

async function main() {
  await prisma.shopSetting.upsert({ where: { id: 1 }, update: {}, create: {} });

  await prisma.staffUser.upsert({
    where: { email: "admin@nahidshoppingbd.com" },
    update: {},
    create: {
      name: "Store Owner",
      email: "admin@nahidshoppingbd.com",
      passwordHash: hashPassword(process.env.INITIAL_ADMIN_PASSWORD || "ChangeMe123!"),
      role: "Administrator",
    },
  });

  const cats = [
    { slug: "baby-care", name: "Baby Care", sortOrder: 1 },
    { slug: "baby-gear", name: "Baby Gear", sortOrder: 2 },
    { slug: "mom-maternity", name: "Mom & Maternity", sortOrder: 3 },
    { slug: "lifestyle", name: "Lifestyle", sortOrder: 4 },
    { slug: "home-decor", name: "Home Decor", sortOrder: 5 },
    { slug: "home-essentials", name: "Home Essentials", sortOrder: 6 },
    { slug: "combo-deals", name: "Combo Deals", sortOrder: 7 },
    { slug: "gadgets", name: "Gadgets", sortOrder: 8 },
    { slug: "offers", name: "Offers", sortOrder: 9, isOffer: true },
  ];

  const catMap = new Map<string, string>();
  for (const c of cats) {
    const saved = await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
    catMap.set(c.slug, saved.id);
  }

  for (const p of sampleProducts) {
    const categoryId = catMap.get(p.categorySlug);
    if (!categoryId) continue;
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: {
        sku: p.sku,
        slug: p.slug,
        name: p.name,
        shortDesc: p.shortDesc,
        categoryId,
        tags: p.tags,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        costPrice: p.costPrice,
        weightGrams: p.weightGrams,
        stock: p.stock,
        lowStockAlert: p.lowStockAlert,
        soldLast30Days: p.soldLast30Days,
        displayLevel: p.displayLevel,
        visible: p.visible,
        featured: p.featured,
        isNewBadge: p.isNewBadge,
        images: p.images,
      },
    });
  }

  await prisma.banglishKeyword.deleteMany();
  await prisma.banglishKeyword.createMany({ data: banglishWords });

  await prisma.coupon.upsert({
    where: { code: "EID20" },
    update: {},
    create: { code: "EID20", type: "PERCENT", value: 20, minOrder: 500, maxDiscount: 300, maxUses: 100 },
  });

  console.log(`Seed complete: 9 categories, ${sampleProducts.length} products, ${banglishWords.length} Banglish keywords, EID20 coupon, default admin.`);

  // Seed protected Owner Administrator Gmail (Invite-Only Whitelist)
  const ownerEmail = (process.env.OWNER_ADMIN_EMAIL || "hasannahidgmeil@gmail.com").trim().toLowerCase();
  await prisma.staffWhitelist.upsert({
    where: { email: ownerEmail },
    update: { role: "Administrator", status: "Active", isOwner: true },
    create: {
      email: ownerEmail,
      name: "Nahid (Owner)",
      role: "Administrator",
      status: "Active",
      isOwner: true,
      twoFactorOn: true,
    },
  });
}

main().finally(() => prisma.$disconnect());
