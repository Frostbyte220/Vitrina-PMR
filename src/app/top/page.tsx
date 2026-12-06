import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Flame } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BackButton } from "@/components/ui/BackButton";
import { ShopCityFilter } from "@/components/shops/ShopCityFilter";
import { StoreCardGrid } from "@/components/shops/StoreCardGrid";
import { ShopsNavTabs } from "@/components/shops/ShopsNavTabs";
import { HIDDEN_STORE_PRISMA_NOT, isHiddenStore } from "@/lib/storeFilter";

export const metadata: Metadata = {
  title: "Топ недели — лучшие магазины Приднестровья",
  description: "Подборка рекомендованных локальных магазинов Приднестровья со статусом «Топ недели».",
  alternates: {
    canonical: "https://www.e-vitrina.com/top",
  },
  openGraph: {
    title: "Топ недели — E-Vitrina PMR",
    description: "Подборка рекомендованных локальных магазинов Приднестровья со статусом «Топ недели».",
    url: "https://www.e-vitrina.com/top",
    siteName: "E-Vitrina PMR",
    locale: "ru_RU",
    type: "website",
  },
};

export const revalidate = 60;

export default async function TopStoresPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const citiesParam = params.cities || "";
  const selectedCities = citiesParam ? citiesParam.split(",").filter(Boolean) : [];

  const nowDate = new Date();
  const now = nowDate.getTime();

  const whereClause =
    selectedCities.length > 0
      ? {
          boostedUntil: { gt: nowDate },
          cities: { hasSome: selectedCities },
          NOT: HIDDEN_STORE_PRISMA_NOT,
        }
      : {
          boostedUntil: { gt: nowDate },
          NOT: HIDDEN_STORE_PRISMA_NOT,
        };

  const rawStores = await prisma.store.findMany({
    where: whereClause,
    orderBy: [{ boostedUntil: "desc" }, { createdAt: "desc" }],
    take: 50,
    select: {
      id: true,
      name: true,
      slug: true,
      instagram: true,
      cities: true,
      coverUrl: true,
      avatarUrl: true,
      isVerified: true,
      boostedUntil: true,
      _count: {
        select: {
          products: {
            where: { deletedAt: null, status: "Активен" },
          },
        },
      },
    },
  });

  const stores = rawStores.filter((s) => !isHiddenStore(s));

  return (
    <main className="min-h-screen bg-gray-50 pb-24">
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <BackButton />
      </div>

      {/* Шапка раздела */}
      <section className="bg-white px-4 py-10 shadow-sm sm:px-6 lg:px-8 text-center">
        <div className="mx-auto max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-700 mb-3">
            <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            <span>Рекомендации площадки</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Топ недели
          </h1>
          <p className="mt-3 text-base text-gray-500">
            Актуальная подборка магазинов Приднестровья со статусом «Топ недели».
          </p>

          {/* Вкладки и фильтр по городам */}
          <div className="mt-6 flex flex-col items-center justify-center gap-3">
            <ShopsNavTabs activeTab="top" citiesParam={citiesParam} />
            <Suspense fallback={null}>
              <ShopCityFilter />
            </Suspense>
          </div>

          <p className="mt-3 text-sm text-gray-400">
            {selectedCities.length > 0 ? (
              <>
                В топе{" "}
                <span className="font-semibold text-gray-700">{stores.length}</span>{" "}
                {stores.length === 1 ? "магазин" : stores.length < 5 ? "магазина" : "магазинов"}
                {" "}в{" "}
                <span className="text-rose-600 font-medium">{selectedCities.join(", ")}</span>
              </>
            ) : (
              <>
                В топе сейчас{" "}
                <span className="font-semibold text-gray-700">{stores.length}</span>{" "}
                {stores.length === 1 ? "магазин" : stores.length < 5 ? "магазина" : "магазинов"}
              </>
            )}
          </p>
        </div>
      </section>

      {/* Список магазинов из топа */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {stores.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-amber-200 bg-white py-16 text-center px-4">
            <Flame className="h-12 w-12 text-amber-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900">
              {selectedCities.length > 0
                ? "В выбранных городах пока нет магазинов в топе"
                : "Список «Топ недели» пока пуст"}
            </h3>
            <p className="mt-2 text-sm text-gray-500 max-w-xs mx-auto">
              {selectedCities.length > 0
                ? "Попробуйте выбрать другой город или посмотрите все магазины."
                : "Магазины со статусом «Топ недели» появятся здесь автоматически."}
            </p>
            <Link
              href="/shops"
              className="mt-6 rounded-xl bg-gray-900 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-gray-800"
            >
              Все магазины
            </Link>
          </div>
        ) : (
          <StoreCardGrid stores={stores} now={now} />
        )}
      </section>
    </main>
  );
}
