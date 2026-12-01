import Link from "next/link";
import Image from "next/image";
import { Store as StoreIcon, MapPin, Flame } from "lucide-react";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { isActiveBoosted } from "@/lib/ranking";

export interface ShopListItem {
  id: string;
  name: string;
  slug: string;
  instagram: string | null;
  cities: string[];
  coverUrl: string | null;
  avatarUrl: string | null;
  isVerified: boolean;
  boostedUntil: Date | string | null;
  _count: {
    products: number;
  };
}

interface ShopsNavTabsProps {
  activeTab: "all" | "top";
  citiesParam?: string;
}

/**
 * Переключатель вкладок между всеми магазинами (/shops) и разделом «Топ недели» (/top).
 */
export function ShopsNavTabs({ activeTab, citiesParam }: ShopsNavTabsProps) {
  const qs = citiesParam ? `?cities=${encodeURIComponent(citiesParam)}` : "";

  return (
    <div className="inline-flex items-center rounded-full bg-gray-100 p-1 border border-gray-200/80">
      <Link
        href={`/shops${qs}`}
        replace
        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
          activeTab === "all"
            ? "bg-white text-gray-900 shadow-sm"
            : "text-gray-600 hover:text-gray-900"
        }`}
      >
        <StoreIcon className="h-4 w-4" />
        <span>Все магазины</span>
      </Link>
      <Link
        href={`/top${qs}`}
        replace
        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
          activeTab === "top"
            ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm"
            : "text-amber-700 hover:text-amber-800 hover:bg-amber-50/70"
        }`}
      >
        <Flame className={`h-4 w-4 ${activeTab === "top" ? "fill-current" : "text-amber-500"}`} />
        <span>Топ недели</span>
      </Link>
    </div>
  );
}

interface StoreCardGridProps {
  stores: ShopListItem[];
  now: number;
}

/**
 * Сетка карточек магазинов для разделов /shops и /top.
 */
export function StoreCardGrid({ stores, now }: StoreCardGridProps) {
  return (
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
  );
}
