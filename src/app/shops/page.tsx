import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { Store as StoreIcon, MapPin, Flame } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BackButton } from "@/components/ui/BackButton";
import { ShopCityFilter } from "@/components/shops/ShopCityFilter";
import { HIDDEN_STORE_PRISMA_NOT, isHiddenStore } from "@/lib/storeFilter";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { isActiveBoosted } from "@/lib/ranking";

export const metadata: Metadata = {
  title: "Магазины и бренды Приднестровья — каталог витрин",
  description: "Каталог всех локальных магазинов, брендов и продавцов Приднестровья (Тирасполь, Бендеры, Рыбница и др.). Выбирайте магазины своего города.",
  keywords: [
    "магазины Приднестровья",
    "магазины Тирасполь",
    "шоурумы Бендеры",
    "каталог магазинов ПМР",
    "E-Vitrina PMR",
  ],
  alternates: {
    canonical: "https://www.e-vitrina.com/shops",
  },
  openGraph: {
    title: "Магазины и бренды Приднестровья — E-Vitrina PMR",
    description: "Каталог всех локальных магазинов, брендов и продавцов Приднестровья.",
    url: "https://www.e-vitrina.com/shops",
    siteName: "E-Vitrina PMR",
    locale: "ru_RU",
    type: "website",
  },
};

export const revalidate = 60;

export default async function ShopsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const citiesParam = params.cities || "";
  const selectedCities = citiesParam ? citiesParam.split(",").filter(Boolean) : [];

  const whereClause =
    selectedCities.length > 0
      ? {
          cities: { hasSome: selectedCities },
          NOT: HIDDEN_STORE_PRISMA_NOT,
        }
      : { NOT: HIDDEN_STORE_PRISMA_NOT };

  const rawStores = await prisma.store.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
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
      createdAt: true,
      _count: {
        select: {
          products: {
            where: { deletedAt: null, status: "Активен" },
          },
        },
      },
    },
  });

  const now = Date.now();
  const stores = rawStores
    .filter((s) => !isHiddenStore(s))
    .sort((a, b) => {
      const aTop = isActiveBoosted(a.boostedUntil, now) ? 1 : 0;
      const bTop = isActiveBoosted(b.boostedUntil, now) ? 1 : 0;
      if (aTop !== bTop) return bTop - aTop;
      if (aTop && bTop) {
        return new Date(b.boostedUntil!).getTime() - new Date(a.boostedUntil!).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <main className="min-h-screen bg-gray-50 pb-24">
      {/* Кнопка Назад */}
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <BackButton />
      </div>

      {/* Шапка */}
      <section className="bg-white px-4 py-10 shadow-sm sm:px-6 lg:px-8 text-center">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Магазины и бренды
          </h1>
          <p className="mt-3 text-base text-gray-500">
            Список всех продавцов на нашей платформе. Поддержите локальный бизнес Приднестровья!
          </p>

          {/* Фильтр по городам */}
          <div className="mt-6 flex items-center justify-center gap-3">
            <Suspense fallback={null}>
              <ShopCityFilter />
            </Suspense>
          </div>

          {/* Счётчик результатов */}
          <p className="mt-3 text-sm text-gray-400">
            {selectedCities.length > 0 ? (
              <>
                Найдено{" "}
                <span className="font-semibold text-gray-700">{stores.length}</span>{" "}
                {stores.length === 1 ? "магазин" : stores.length < 5 ? "магазина" : "магазинов"}
                {" "}в{" "}
                <span className="text-rose-600 font-medium">{selectedCities.join(", ")}</span>
              </>
            ) : (
              <>
                Всего{" "}
                <span className="font-semibold text-gray-700">{stores.length}</span>{" "}
                {stores.length === 1 ? "магазин" : stores.length < 5 ? "магазина" : "магазинов"}
              </>
            )}
          </p>
        </div>
      </section>

      {/* Список магазинов */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {stores.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-gray-200 bg-white py-16 text-center">
            <MapPin className="h-12 w-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900">
              В выбранных городах магазинов нет
            </h3>
            <p className="mt-2 text-sm text-gray-500 max-w-xs mx-auto">
              Попробуйте выбрать другой город или сбросьте фильтр.
            </p>
            <Link
              href="/shops"
              className="mt-6 rounded-xl bg-gray-900 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-gray-800"
            >
              Показать все магазины
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((store) => {
              const cleanInstagram = store.instagram
                ? store.instagram.trim().replace(/^@/, "")
                : "";
              const shopHref = cleanInstagram
                ? `/shop/${cleanInstagram}`
                : `/shop/${store.slug}`;
              const cityLabel =
                store.cities && store.cities.length > 0
                  ? store.cities.join(", ")
                  : "ПМР";

              const isStoreTop = isActiveBoosted(store.boostedUntil, now);

              return (
                <Link
                  key={store.id}
                  href={shopHref}
                  className={`group relative flex flex-col overflow-hidden rounded-[2rem] bg-white border shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-12px_rgba(0,0,0,0.1)] ${
                    isStoreTop
                      ? "border-amber-300 ring-1 ring-amber-200/70 hover:border-amber-400"
                      : "border-gray-100 hover:border-gray-200"
                  }`}
                >
                  {/* Обложка */}
                  <div className="h-32 w-full bg-gradient-to-r from-gray-100 to-gray-200 relative overflow-hidden">
                    {isStoreTop && (
                      <span className="absolute left-3.5 top-3.5 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-md">
                        <Flame className="h-3 w-3 fill-current" />
                        <span>ТОП недели</span>
                      </span>
                    )}
                    {store.coverUrl ? (
                      <Image
                        src={store.coverUrl}
                        alt={`Обложка ${store.name}`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-rose-100 to-teal-50 opacity-80" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  </div>

                  <div className="relative flex flex-col items-center px-6 pb-8 text-center">
                    {/* Аватарка */}
                    <div className="relative -mt-12 mb-4 h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-white shadow-md shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:border-rose-50">
                      {store.avatarUrl ? (
                        <Image
                          src={store.avatarUrl}
                          alt={store.name}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500 via-pink-600 to-rose-700 text-white text-3xl font-black shadow-inner">
                          {store.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-center gap-1.5 max-w-full px-2">
                      <h3 className="text-xl font-bold tracking-tight text-gray-900 group-hover:text-rose-600 transition-colors line-clamp-1">
                        {store.name}
                      </h3>
                      {store.isVerified && <VerifiedBadge size="md" />}
                    </div>

                    {cleanInstagram && (
                      <p className="mt-1 text-sm font-medium text-rose-500/80">
                        @{cleanInstagram}
                      </p>
                    )}

                    <div className="mt-5 flex w-full items-center justify-center gap-6 text-sm text-gray-500 border-t border-gray-50 pt-5">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        <span className="truncate max-w-[100px]">{cityLabel}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <StoreIcon className="h-4 w-4 text-gray-400" />
                        <span>{store._count.products} товаров</span>
                      </div>
                    </div>

                    {/* Декоративная кнопка при наведении */}
                    <div className="absolute bottom-0 left-0 w-full translate-y-full bg-rose-600 py-3 text-center text-sm font-semibold text-white transition-transform duration-300 group-hover:translate-y-0">
                      Перейти в магазин
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
