import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Product } from "@/types";
import { Pagination } from "@/components/Pagination";
import { ProductsTableClient } from "./ProductsTableClient";
import type { Metadata } from "next";
import { getRussianStem, BRAND_SYNONYMS } from "@/lib/searchUtils";

export const metadata: Metadata = {
  title: "Мои товары | E-Vitrina PMR",
};

const ITEMS_PER_PAGE = 20;

export default async function DashboardProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/login");
  }

  const params = await searchParams;
  const q = (params.q || "").trim();
  const currentPage = Number(params.page) || 1;
  const skip = (currentPage - 1) * ITEMS_PER_PAGE;

  const stem = q ? getRussianStem(q.toLowerCase()) : "";
  const synonym = q ? BRAND_SYNONYMS[q.toLowerCase()] : "";

  const whereClause = {
    deletedAt: null,
    ...(session.user.id
      ? { userId: session.user.id }
      : { user: { email: session.user.email } }),
    OR: q
      ? [
          { title: { contains: q, mode: "insensitive" as const } },
          { description: { contains: q, mode: "insensitive" as const } },
          ...(stem.length >= 3 && stem !== q.toLowerCase()
            ? [
                { title: { contains: stem, mode: "insensitive" as const } },
                { description: { contains: stem, mode: "insensitive" as const } },
              ]
            : []),
          ...(synonym
            ? [
                { title: { contains: synonym, mode: "insensitive" as const } },
                { description: { contains: synonym, mode: "insensitive" as const } },
              ]
            : []),
        ]
      : undefined,
  };

  const [dbProducts, totalCount, userWithStore] = await Promise.all([
    prisma.product.findMany({
      where: whereClause,
      skip: skip,
      take: ITEMS_PER_PAGE,
      orderBy: { createdAt: "desc" },
      // select вместо include: user:true — избегаем over-fetching (password hash и т.д.)
      select: {
        id: true,
        title: true,
        price: true,
        oldPrice: true,
        currency: true,
        category: true,
        categories: true,
        subCategory: true,
        sizes: true,
        variants: true,
        availability: true,
        images: true,
        description: true,
        status: true,
        userId: true,
        viewsCount: true,
        contactClicksCount: true,
        bumpedAt: true,
        lastBoostedAt: true,
        boostedUntil: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
        user: {
          select: {
            name: true,
            instagram: true,
          },
        },
      },
    }),
    prisma.product.count({
      where: whereClause,
    }),
    prisma.user.findFirst({
      where: session.user.id
        ? { id: session.user.id }
        : { email: session.user.email },
      select: {
        store: {
          select: {
            lastFreeBoostAt: true,
            boostedUntil: true,
          },
        },
      },
    }),
  ]);

  let lastFreeBoostAt = userWithStore?.store?.lastFreeBoostAt ?? null;
  if (!userWithStore?.store) {
    const latestBoosted = await prisma.product.findFirst({
      where: {
        deletedAt: null,
        lastBoostedAt: { not: null },
        ...(session.user.id
          ? { userId: session.user.id }
          : { user: { email: session.user.email } }),
      },
      orderBy: { lastBoostedAt: "desc" },
      select: { lastBoostedAt: true },
    });
    lastFreeBoostAt = latestBoosted?.lastBoostedAt ?? null;
  }

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  const products: Product[] = dbProducts.map((p) => {
    return {
      id: p.id,
      title: p.title,
      price: p.price,
      oldPrice: p.oldPrice,
      currency: (p as any).currency || "RUB",
      category: p.category,
      categories: p.categories && p.categories.length > 0 ? p.categories : [p.category],
      subCategory: p.subCategory,
      sizes: p.sizes || [],
      variants: (p as any).variants ?? null,
      images: p.images,
      shopName: p.user?.name || "Магазин",
      shopUsername: p.user?.instagram || "",
      description: p.description,
      status: p.status || "Активен",
      availability: p.availability || "В наличии",
      userId: p.userId,
      viewsCount: p.viewsCount,
      contactClicksCount: p.contactClicksCount,
      bumpedAt: p.bumpedAt,
      lastBoostedAt: p.lastBoostedAt,
      boostedUntil: p.boostedUntil,
    } as Product;
  });

  return (
    <main className="mx-auto w-full max-w-7xl min-w-0 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-8 flex-1">
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-text-main">
          Управление товарами
        </h1>
        <p className="text-sm text-text-muted">
          Здесь вы можете редактировать, скрывать, поднимать в топ или удалять ваши товары.
        </p>
      </div>

      <ProductsTableClient
        items={products}
        searchQuery={q}
        lastFreeBoostAt={lastFreeBoostAt ? lastFreeBoostAt.toISOString() : null}
        storeBoostedUntil={userWithStore?.store?.boostedUntil ? userWithStore.store.boostedUntil.toISOString() : null}
      />

      {totalPages > 1 && (
        <div className="mt-8">
          <Pagination totalPages={totalPages} currentPage={currentPage} />
        </div>
      )}
    </main>
  );
}
