"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/product/ProductCard";
import { Pagination } from "@/components/Pagination";
import { Loader2, Flame } from "lucide-react";
import { CATEGORY_ALIASES } from "@/lib/constants/categories";
import { BRAND_SYNONYMS, fuzzyMatchText } from "@/lib/searchUtils";
import { useCatalogFilterStore } from "@/store/useCatalogFilterStore";
import { applyTopBoostRanking, getEffectiveBumpTime, getWeeklyTopProducts } from "@/lib/ranking";
import { convertPriceToRub } from "@/lib/utils";

const ITEMS_PER_PAGE = 12;

function pluralizeProducts(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 19) return "товаров";
  if (mod10 === 1) return "товар";
  if (mod10 >= 2 && mod10 <= 4) return "товара";
  return "товаров";
}

interface ProductCatalogClientProps {
  initialProducts: any[];
  initialTotalCount: number;
  initialTotalPages: number;
  initialPage: number;
  catalogPool?: any[];
  catalogTotalCount?: number;
}

export function ProductCatalogClient({
  initialProducts,
  initialTotalCount,
  initialPage,
  catalogPool,
  catalogTotalCount,
}: ProductCatalogClientProps) {
  const searchParams = useSearchParams();

  const {
    selectedCategory: storeCat,
    selectedSubCategory: storeSub,
    currentPage: storePage,
    sort: storeSort,
    discount: storeDiscount,
    availability: storeAvailability,
    minPrice: storeMinPrice,
    maxPrice: storeMaxPrice,
    cities: storeCities,
    sizes: storeSizes,
    searchQuery: storeSearchQuery,
    setPage,
    isInitialized,
    initFromUrl,
    resetFilters,
  } = useCatalogFilterStore();

  // Инициализация при первой загрузке — читаем всё из URL
  useEffect(() => {
    if (!isInitialized) {
      initFromUrl(searchParams);
    }
  }, [isInitialized, searchParams, initFromUrl, initialPage]);

  // Слушаем кнопки Назад/Вперед в браузере
  useEffect(() => {
    const handlePopState = () => {
      const url = new URL(window.location.href);
      initFromUrl(url.searchParams);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [initFromUrl]);

  // URL-фоллбэки для состояния до инициализации стора (читаются всегда, без условий)
  const urlCities = useMemo(
    () => (searchParams.get("cities") ?? "").split(",").filter(Boolean),
    [searchParams]
  );
  const urlSizes = useMemo(
    () => (searchParams.get("sizes") ?? "").split(",").map(s => s.trim()).filter(Boolean),
    [searchParams]
  );

  // Текстовый поиск читаем с приоритетом стора (<1 мс), fallback из URL до гидратации
  const q = (isInitialized ? storeSearchQuery : (searchParams.get("q") ?? "")).trim().toLowerCase();

  // Параметры фильтрации — приоритет у стора (0 мс); до инициализации — URL
  const category     = isInitialized ? (storeCat  || undefined) : (searchParams.get("category") ?? undefined);
  const subCategory  = isInitialized ? (storeSub  || undefined) : (searchParams.get("sub")      ?? undefined);
  const page         = isInitialized ? (storePage || 1)         : (Number(searchParams.get("page")) || initialPage || 1);
  const sort         = isInitialized ? storeSort                : (searchParams.get("sort")         || "newest");
  const discount     = isInitialized ? storeDiscount            : (searchParams.get("discount")     === "true");
  const availability = isInitialized ? (storeAvailability || undefined) : (searchParams.get("availability") ?? undefined);
  const minPrice     = isInitialized ? (storeMinPrice ? Number(storeMinPrice) : null) : (searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : null);
  const maxPrice     = isInitialized ? (storeMaxPrice ? Number(storeMaxPrice) : null) : (searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : null);
  const selectedCities = isInitialized ? storeCities : urlCities;
  const selectedSizes  = isInitialized ? storeSizes  : urlSizes;

  // Полный пул каталога (загруженный на сервере)
  const pool = useMemo(() => {
    return catalogPool && catalogPool.length > 0 ? catalogPool : initialProducts;
  }, [catalogPool, initialProducts]);
  const realTotalAllCount = catalogTotalCount ?? Math.max(pool.length, initialTotalCount);
  const isPoolComplete = pool.length >= realTotalAllCount;
  const hasFilters = Boolean(
    (category && category !== "Все") ||
      subCategory ||
      discount ||
      availability ||
      minPrice !== null ||
      maxPrice !== null ||
      selectedCities.length > 0 ||
      selectedSizes.length > 0 ||
      q
  );

  // Мгновенная in-memory фильтрация (<1 мс, 60+ FPS)
  const inMemoryResult = useMemo(() => {
    const hasCategory  = Boolean(category && category !== "Все");
    const hasCities    = selectedCities.length > 0;
    const hasSizes     = selectedSizes.length > 0;
    const hasMinPrice  = minPrice !== null && !isNaN(minPrice);
    const hasMaxPrice  = maxPrice !== null && !isNaN(maxPrice);

    // 1. Быстрая фильтрация O(N) в 1 проход (<1 мс)
    const list = pool.filter((p: any) => {
      // Категория с учётом синонимов (алиасов)
      if (hasCategory) {
        const aliases = CATEGORY_ALIASES[category!] || [category!];
        const pCats: string[] = Array.isArray(p.categories) && p.categories.length > 0
          ? p.categories
          : (p.category ? [p.category] : []);
        if (!pCats.some((c) => aliases.includes(c))) return false;
      }

      // Подкатегория (умный поиск: точное совпадение subCategory, вхождение подстроки или вхождение в title)
      if (subCategory) {
        const subLower  = subCategory.toLowerCase();
        const pSubLower = (p.subCategory || "").toLowerCase();
        const pTitleLower = (p.title || "").toLowerCase();
        const matchesSub =
          pSubLower === subLower ||
          pSubLower.includes(subLower) ||
          pTitleLower.includes(subLower);
        if (!matchesSub) return false;
      }

      // Скидка
      if (discount && (!p.oldPrice || p.oldPrice <= p.price)) return false;

      // Наличие
      if (availability) {
        const pAvail = p.availability || "В наличии";
        if (pAvail !== availability) return false;
      }

      // Диапазон цен (приводим к Руб ПМР с учётом валюты товара)
      if (hasMinPrice || hasMaxPrice) {
        const priceInRub = convertPriceToRub(p.price, p.currency);
        if (hasMinPrice && priceInRub < minPrice!) return false;
        if (hasMaxPrice && priceInRub > maxPrice!) return false;
      }

      // Размеры
      if (hasSizes) {
        const pSizes: string[] = Array.isArray(p.sizes) ? p.sizes : [];
        if (!selectedSizes.some((s) => pSizes.includes(s))) return false;
      }

      // Города доставки магазина
      if (hasCities) {
        const storeCities: string[] = p.store?.cities || p.user?.store?.cities || [];
        if (!selectedCities.some((c) => storeCities.includes(c))) return false;
      }

      // Поисковый запрос (умный мгновенный поиск: мультитокены, синонимы брендов, стемминг русских падежей)
      if (q) {
        const title = (p.title || "").toLowerCase();
        const desc = (p.description || "").toLowerCase();
        const cat = (Array.isArray(p.categories) ? p.categories.join(" ") : p.category || "").toLowerCase();
        const sub = (p.subCategory || "").toLowerCase();
        const storeName = (p.store?.name || p.user?.store?.name || "").toLowerCase();
        const combined = `${title} ${desc} ${cat} ${sub} ${storeName}`;

        let matched = combined.includes(q);

        if (!matched && BRAND_SYNONYMS[q]) {
          matched = combined.includes(BRAND_SYNONYMS[q]);
        }

        if (!matched) {
          const words = q.split(/\s+/).filter(Boolean);
          if (words.length > 0) {
            matched = words.every((w) => fuzzyMatchText(combined, w));
          }
        }

        if (!matched) return false;
      }

      return true;
    });

    // 2. Сортировка
    let sortedList = list;
    if (sort === "price_asc") {
      sortedList.sort(
        (a: any, b: any) =>
          convertPriceToRub(a.price, a.currency) - convertPriceToRub(b.price, b.currency)
      );
    } else if (sort === "price_desc") {
      sortedList.sort(
        (a: any, b: any) =>
          convertPriceToRub(b.price, b.currency) - convertPriceToRub(a.price, a.currency)
      );
    } else if (sort === "oldest") {
      sortedList.sort((a: any, b: any) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (timeA !== timeB) return timeA - timeB;
        return (a.id || "").localeCompare(b.id || "");
      });
    } else if (sort === "title_asc" || sort === "title") {
      sortedList.sort((a: any, b: any) => (a.title || "").localeCompare(b.title || ""));
    } else {
      // newest (по умолчанию): учитываем бесплатные поднятия (bumpedAt) и ТОП-закрепления с правилом разнообразия
      sortedList.sort((a: any, b: any) => {
        const timeA = getEffectiveBumpTime(a);
        const timeB = getEffectiveBumpTime(b);
        if (timeB !== timeA) return timeB - timeA;
        return (b.id || "").localeCompare(a.id || "");
      });
      sortedList = applyTopBoostRanking(sortedList, { maxTopTotal: 4, maxPerStore: 1 });
    }

    const count      = sortedList.length;
    const pages      = Math.ceil(count / ITEMS_PER_PAGE) || 1;
    const startIndex = (page - 1) * ITEMS_PER_PAGE;
    const paginated  = sortedList.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    return { products: paginated, totalCount: count, totalPages: pages };
  }, [pool, category, subCategory, discount, availability, minPrice, maxPrice, selectedSizes, selectedCities, q, sort, page]);

  // Серверный fallback:
  // 1) для глубокого нечеткого поиска (когда in-memory по 'q' ничего не нашёл),
  // 2) когда в базе больше товаров, чем поместилось в in-memory пул (isPoolComplete === false)
  const [serverFallbackData, setServerFallbackData] = useState<{
    products: any[];
    totalCount: number;
    totalPages: number;
  } | null>(null);
  const [isFetchingFallback, setIsFetchingFallback] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const needsServerQuery =
    (!isPoolComplete && (hasFilters || sort !== "newest" || page * ITEMS_PER_PAGE > pool.length)) ||
    Boolean(q && inMemoryResult.totalCount === 0);

  useEffect(() => {
    if (needsServerQuery) {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsFetchingFallback(true);
      const params = new URLSearchParams();
      if (category && category !== "Все") params.set("category", category);
      if (subCategory) params.set("sub", subCategory);
      if (q) params.set("q", q);
      if (page > 1) params.set("page", String(page));
      if (sort && sort !== "newest") params.set("sort", sort);
      if (discount) params.set("discount", "true");
      if (availability) params.set("availability", availability);
      if (minPrice !== null && !isNaN(minPrice)) params.set("minPrice", String(minPrice));
      if (maxPrice !== null && !isNaN(maxPrice)) params.set("maxPrice", String(maxPrice));
      if (selectedCities.length > 0) params.set("cities", selectedCities.join(","));
      if (selectedSizes.length > 0) params.set("sizes", selectedSizes.join(","));

      const queryString = params.toString();
      fetch(`/api/products${queryString ? `?${queryString}` : ""}`, { signal: controller.signal })
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data.products) && (data.products.length > 0 || !isPoolComplete)) {
            setServerFallbackData({
              products: data.products,
              totalCount: data.totalCount ?? data.products.length,
              totalPages: data.totalPages ?? 1,
            });
          }
          setIsFetchingFallback(false);
        })
        .catch((e) => {
          if (e.name !== "AbortError") setIsFetchingFallback(false);
        });
    } else {
      setServerFallbackData(null);
    }
  }, [
    needsServerQuery,
    isPoolComplete,
    category,
    subCategory,
    q,
    page,
    sort,
    discount,
    availability,
    minPrice,
    maxPrice,
    selectedCities,
    selectedSizes,
  ]);

  // Данные для отображения
  const activeData = serverFallbackData ?? inMemoryResult;
  const products   = activeData.products;
  const totalCount = !serverFallbackData && !hasFilters ? realTotalAllCount : activeData.totalCount;
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE) || 1;

  const priceLabel = minPrice && maxPrice
    ? `${minPrice}–${maxPrice} Руб`
    : minPrice
    ? `от ${minPrice} Руб`
    : maxPrice
    ? `до ${maxPrice} Руб`
    : null;

  function HeadingText() {
    const isAvail    = availability === "В наличии";
    const availPrefix = isAvail ? "В наличии: " : "";

    if (discount) {
      return (
        <>
          {isAvail ? "Товары в наличии со скидкой" : "Товары со скидкой"}{" "}
          {selectedCities.length > 0 && (
            <span className="text-rose-600 font-semibold">: {selectedCities.join(", ")}</span>
          )}
          {priceLabel && <span className="text-gray-500 font-normal text-sm ml-2">({priceLabel})</span>}
        </>
      );
    }
    if (selectedCities.length > 0) {
      return (
        <>
          {availPrefix}Товары: <span className="text-rose-600 font-semibold">{selectedCities.join(", ")}</span>
          {selectedSizes.length > 0 && (
            <span className="text-gray-500 font-normal text-sm ml-2">(размер: {selectedSizes.join(", ")})</span>
          )}
          {priceLabel && <span className="text-gray-500 font-normal text-sm ml-2">({priceLabel})</span>}
        </>
      );
    }
    if (selectedSizes.length > 0) {
      return (
        <>
          {availPrefix}Товары <span className="text-rose-600 font-semibold">(размер: {selectedSizes.join(", ")})</span>
          {priceLabel && <span className="text-gray-500 font-normal text-sm ml-2">({priceLabel})</span>}
        </>
      );
    }
    if (priceLabel) {
      return <>{availPrefix}Товары <span className="text-rose-600 font-semibold">({priceLabel})</span></>;
    }
    if (isAvail) return <>Товары в наличии</>;
    return <>Каталог товаров</>;
  }

  function emptyText() {
    if (discount && availability) return "Пока нет товаров в наличии со скидкой по вашим фильтрам";
    if (availability) return "Пока нет товаров в наличии по вашим фильтрам";
    if (discount)     return "Пока нет товаров со скидкой по вашим фильтрам";
    if (minPrice || maxPrice) {
      const lbl = priceLabel ?? "";
      return `В диапазоне ${lbl} пока нет товаров`;
    }
    if (selectedCities.length > 0) return `В ${selectedCities.join(", ")} пока нет товаров по вашим фильтрам`;
    if (selectedSizes.length > 0)  return `В выбранных размерах (${selectedSizes.join(", ")}) пока нет товаров`;
    if (q) return `По запросу «${q}» ничего не найдено`;
    return "По вашим фильтрам ничего не найдено";
  }

  const weeklyTopProducts = useMemo(() => {
    if (hasFilters || page !== 1) return [];
    return getWeeklyTopProducts(pool, { maxTotal: 4, maxPerStore: 1 });
  }, [pool, hasFilters, page]);

  return (
    <div className="relative min-h-[500px]">
      {/* Витрина «Товары недели» на первой странице без фильтров */}
      {weeklyTopProducts.length > 0 && (
        <section
          aria-label="Товары недели"
          className="mb-8 rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/75 via-white to-orange-50/40 p-3.5 sm:p-5 shadow-2xs"
        >
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs">
                <Flame className="h-4 w-4 fill-current" />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-gray-900">
                Товары недели
              </h2>
              <span className="hidden sm:inline-flex items-center rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                Выбор витрины
              </span>
            </div>
            <Link
              href="/top"
              prefetch={true}
              className="text-xs sm:text-sm font-semibold text-amber-700 hover:text-amber-900 transition-colors whitespace-nowrap"
            >
              ТОП-магазины →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
            {weeklyTopProducts.map((product, i) => (
              <ProductCard
                key={`weekly-${product.id}`}
                product={product as any}
                priority={i < 4}
                activeCities={selectedCities}
              />
            ))}
          </div>
        </section>
      )}
      {/* Фоновый индикатор только при глубоком серверном поиске */}
      {isFetchingFallback && (
        <div className="absolute inset-x-0 top-0 z-10 flex justify-center pt-6 pointer-events-none">
          <div className="flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 shadow-lg border border-gray-100 backdrop-blur-sm">
            <Loader2 className="h-4 w-4 animate-spin text-rose-500" />
            <span className="text-sm font-medium text-gray-600">Глубокий поиск...</span>
          </div>
        </div>
      )}

      {/* Заголовок + счётчик */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base sm:text-lg font-bold text-gray-900">
          <HeadingText />
        </h2>
        <span className="text-xs sm:text-sm text-gray-500">
          {totalCount} {pluralizeProducts(totalCount)}
        </span>
      </div>

      {products.length === 0 && !isFetchingFallback ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-gray-200 bg-white py-16 text-center">
          <h3 className="text-lg font-semibold text-gray-900">{emptyText()}</h3>
          <p className="mt-2 text-sm text-gray-500 max-w-xs mx-auto">
            Попробуйте изменить параметры или сбросить фильтры.
          </p>
          <button
            type="button"
            onClick={() => {
              resetFilters();
              if (typeof window !== "undefined") {
                const url = new URL(window.location.href);
                url.search = "";
                window.history.replaceState({}, "", url.pathname);
              }
            }}
            className="mt-6 rounded-xl bg-gray-900 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-gray-800 cursor-pointer"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, i) => (
              <ProductCard
                key={product.id}
                product={product as any}
                priority={i < 6}
                activeCities={selectedCities}
              />
            ))}
          </div>
          {totalPages > 1 && (
            <Pagination
              totalPages={totalPages}
              currentPage={page}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}
