"use server";

import { prisma } from "@/lib/prisma";
import type { Product } from "@/types";
import { CATEGORY_ALIASES } from "@/lib/constants/categories";

export interface FetchShopProductsParams {
  storeUserId: string;
  storeName: string;
  storeSlug?: string | null;
  storeInstagram?: string | null;
  storeAvatarUrl?: string | null;
  storeCities?: string[];
  storeTelegram?: string | null;
  storeViber?: string | null;
  storePhone?: string | null;
  storeIsVerified?: boolean;
  storeBoostedUntil?: Date | string | null;
  category?: string;
  subCategory?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "title_asc";
  searchQuery?: string;
  skip?: number;
  take?: number;
}

export async function fetchShopProducts(params: FetchShopProductsParams) {
  const {
    storeUserId,
    storeName,
    storeSlug,
    storeInstagram,
    storeAvatarUrl,
    storeCities = [],
    storeTelegram,
    storeViber,
    storePhone,
    storeIsVerified = false,
    storeBoostedUntil = null,
    category,
    subCategory,
    sort = "newest",
    searchQuery,
    skip = 0,
    take = 12,
  } = params;

  if (!storeUserId) {
    return { products: [], totalCount: 0, hasMore: false };
  }

  const conditions: any[] = [
    { deletedAt: null },
    { userId: storeUserId },
    { status: "Активен" },
  ];

  if (category && category !== "all" && category !== "Все товары") {
    const aliases = CATEGORY_ALIASES[category];
    if (aliases && aliases.length > 0) {
      conditions.push({
        OR: [
          { category: { in: aliases } },
          { categories: { hasSome: aliases } },
        ],
      });
    } else {
      conditions.push({
        OR: [
          { category },
          { categories: { has: category } },
        ],
      });
    }
  }

  if (subCategory && subCategory !== "all") {
    conditions.push({
      OR: [
        { subCategory },
        { subCategory: { contains: subCategory, mode: "insensitive" } },
        { title: { contains: subCategory, mode: "insensitive" } },
      ],
    });
  }

  if (searchQuery && searchQuery.trim()) {
    const q = searchQuery.trim();
    conditions.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    });
  }

  const where = { AND: conditions };

  let orderBy: any = { createdAt: "desc" };
  if (sort === "price_asc") orderBy = { price: "asc" };
  if (sort === "price_desc") orderBy = { price: "desc" };
  if (sort === "title_asc") orderBy = { title: "asc" };

  try {
    const [rawProducts, totalCount] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take,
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
          bumpedAt: true,
          lastBoostedAt: true,
          boostedUntil: true,
          images: true,
          description: true,
          status: true,
          userId: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.product.count({ where }),
    ]);

    const cleanInstagram = storeInstagram ? storeInstagram.replace(/^@/, "") : "";

    const products: Product[] = rawProducts.map((item) => ({
      id: item.id,
      title: item.title,
      price: item.price,
      oldPrice: item.oldPrice,
      currency: (item as any).currency ?? "RUB",
      category: item.category,
      categories: item.categories || (item.category ? [item.category] : []),
      subCategory: item.subCategory,
      sizes: item.sizes || [],
      variants: (item as any).variants ?? null,
      bumpedAt: (item as any).bumpedAt ?? null,
      lastBoostedAt: (item as any).lastBoostedAt ?? null,
      boostedUntil: (item as any).boostedUntil ?? null,
      images:
        item.images && item.images.length > 0
          ? item.images
          : ["https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=800&q=80"],
      shopName: storeName,
      shopUsername: cleanInstagram || storeSlug || "",
      description: item.description,
      status: item.status || "Активен",
      availability: item.availability || "В наличии",
      userId: item.userId,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      store: {
        name: storeName,
        slug: storeSlug,
        instagram: storeInstagram,
        avatarUrl: storeAvatarUrl,
        cities: storeCities,
        telegram: storeTelegram,
        viber: storeViber,
        phone: storePhone,
        isVerified: storeIsVerified,
        boostedUntil: storeBoostedUntil,
      },
    }));

    const hasMore = skip + products.length < totalCount;

    return {
      products,
      totalCount,
      hasMore,
    };
  } catch (error) {
    console.error("Error fetching shop products:", error);
    return { products: [], totalCount: 0, hasMore: false };
  }
}
