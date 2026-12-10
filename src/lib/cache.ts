import { prisma } from "@/lib/prisma";
import { unstable_cache } from "next/cache";

export const getProducts = unstable_cache(
  async (whereClause: any, skip: number, take: number, orderBy: any = { createdAt: "desc" }) => {
    return Promise.all([
      prisma.product.findMany({
        where: whereClause,
        skip,
        take,
        orderBy,
        select: {
          id: true,
          title: true,
          price: true,
          oldPrice: true,
          currency: true,
          images: true,
          category: true,
          categories: true,
          subCategory: true,
          sizes: true,
          variants: true,
          availability: true,
          storeId: true,
          bumpedAt: true,
          lastBoostedAt: true,
          boostedUntil: true,
          createdAt: true,
          user: {
            select: {
              name: true,
              instagram: true,
              avatar: true,
              store: {
                select: {
                  name: true,
                  slug: true,
                  instagram: true,
                  avatarUrl: true,
                  cities: true,
                  phone: true,
                  telegram: true,
                  viber: true,
                  isVerified: true,
                  boostedUntil: true,
                },
              },
            },
          },
          store: {
            select: {
              name: true,
              slug: true,
              instagram: true,
              avatarUrl: true,
              cities: true,
              phone: true,
              telegram: true,
              viber: true,
              isVerified: true,
              boostedUntil: true,
            },
          },
        },
      }),
      prisma.product.count({
        where: whereClause,
      }),
    ]);
  },
  ["products-catalog"],
  { revalidate: 60, tags: ["products"] }
);
