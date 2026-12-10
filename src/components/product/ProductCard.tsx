"use client";

import { useMemo, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Store, MapPin, ShoppingBag, Check, Flame } from "lucide-react";
import { formatPrice, cloudinaryLoader, BLUR_DATA_URL } from "@/lib/utils";
import { isActiveBoosted } from "@/lib/ranking";
import type { Product } from "@/types";
import { useRouter } from "next/navigation";
import { ContactSellerButton } from "./ContactSellerButton";
import { FavoriteButton } from "./FavoriteButton";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { AvailabilityBadge } from "@/components/ui/AvailabilityBadge";
import { useCartStore } from "@/store/useCartStore";
import toast from "react-hot-toast";

interface ProductCardProps {
  product: Product & {
    user?: {
      name?: string | null;
      instagram?: string | null;
      image?: string | null;
      avatar?: string | null;
    } | null;
    store?: {
      name?: string | null;
      slug?: string | null;
      instagram?: string | null;
      avatarUrl?: string | null;
      isVerified?: boolean | null;
    } | null;
    shopUsername?: string;
    shopName?: string;
    image?: string | null;
  };
  priority?: boolean;
  activeCities?: string[];
}

export function ProductCard({ product, priority = false, activeCities }: ProductCardProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isInCart = mounted && cartItems.some((i) => i.productId === product.id);

  // Приоритет данных магазина, затем юзера
  // Используем prod вместо p чтобы избежать конфликта с JSX <p> тегом
  const prod = product as Record<string, any>;
  
  const rawInstagram = product.store?.instagram || prod.user?.store?.instagram || product.user?.instagram || product.shopUsername;
  const cleanInstagram = rawInstagram ? rawInstagram.trim().replace(/^@/, "") : "";
  
  const displayName = product.store?.name || prod.user?.store?.name || product.user?.name || product.shopName || "Магазин";
  const displayUsername = cleanInstagram ? `@${cleanInstagram}` : displayName;

  const shopHref = cleanInstagram ? `/shop/${cleanInstagram}` : "#";

  const storeCities: string[] | undefined = prod.store?.cities || prod.user?.store?.cities;
  
  // Динамически определяем отображаемый город:
  // Если в фильтре выбран город (например, Тирасполь) и магазин там работает,
  // показываем именно Тирасполь (+ остальные города), а не случайный первый город из БД.
  const cityLabel = useMemo(() => {
    if (!storeCities || storeCities.length === 0) return null;

    const matched = activeCities && activeCities.length > 0
      ? storeCities.filter((c) => activeCities.includes(c))
      : [];

    if (matched.length > 0) {
      const otherCount = storeCities.length - matched.length;
      return otherCount > 0
        ? `${matched.join(", ")} (+${otherCount})`
        : matched.join(", ");
    }

    if (storeCities.length <= 2) {
      return storeCities.join(", ");
    }
    return `${storeCities[0]} (+${storeCities.length - 1})`;
  }, [storeCities, activeCities]);

  const storeData = product.store || prod.user?.store;
  const storeContacts = {
    instagram: cleanInstagram || null,
    telegram: storeData?.telegram || null,
    viber: storeData?.viber || null,
    phone: storeData?.phone || null,
  };

  const imageUrl = 
    (Array.isArray(prod.images) && prod.images.length > 0 ? prod.images[0] : null) || 
    prod.image || 
    null;

  // 🔥 Собираем аватарку из всех возможных колонок (включая store.avatarUrl и user.avatar)
  const avatarSrc = 
    product.store?.avatarUrl || 
    prod.store?.avatarUrl || 
    prod.user?.store?.avatarUrl ||
    product.user?.avatar || 
    product.user?.image || 
    prod.user?.avatar || 
    prod.user?.image || 
    null;

  const isVerified = Boolean(
    product.store?.isVerified || 
    prod.store?.isVerified || 
    prod.user?.store?.isVerified
  );

  const productVariants = (prod.variants as { name: string; price: number; oldPrice?: number | null }[] | null) || [];
  const hasVariants = Array.isArray(productVariants) && productVariants.length > 0;
  const isService = prod.category === "Услуги" || (prod as any).categories?.includes("Услуги");
  const isPerfume = prod.category === "Парфюмерия" || (prod as any).categories?.includes("Парфюмерия");
  const isCosmetics = prod.category === "Косметика" || (prod as any).categories?.includes("Косметика");
  const isVolumeVariant = !isService && (isPerfume || isCosmetics || hasVariants);
  const minPriceVariant = hasVariants
    ? productVariants
        .filter((v) => typeof v.price === "number" && v.price > 0)
        .sort((a, b) => a.price - b.price)[0] || null
    : null;
  const minVariantPrice = minPriceVariant ? minPriceVariant.price : product.price;

  // Считаем скидку: для обычных товаров — по oldPrice/price, для вариантов — максимальную скидку среди вариантов
  const variantDiscounts = hasVariants
    ? productVariants
        .filter((v) => v.oldPrice && v.oldPrice > v.price && v.price > 0)
        .map((v) => Math.round(((v.oldPrice! - v.price) / v.oldPrice!) * 100))
    : [];
  const rootDiscount =
    product.oldPrice && product.oldPrice > product.price && product.price > 0
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;
  const discountPercent = hasVariants
    ? variantDiscounts.length > 0
      ? Math.max(...variantDiscounts)
      : rootDiscount
    : rootDiscount;

  const displayOldPrice = hasVariants
    ? minPriceVariant?.oldPrice && minPriceVariant.oldPrice > minPriceVariant.price
      ? minPriceVariant.oldPrice
      : null
    : product.oldPrice && product.oldPrice > product.price && product.price > 0
      ? product.oldPrice
      : null;
  const hasPriceDiscount = Boolean(displayOldPrice);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Если у товара есть размеры или варианты объемов/услуг, клиент должен сам выбрать на странице товара
    if (
      (Array.isArray(prod.sizes) && prod.sizes.length > 0) ||
      hasVariants ||
      isService
    ) {
      toast(
        isPerfume
          ? "Пожалуйста, выберите объем парфюма"
          : isService
          ? "Пожалуйста, выберите вариант услуги и время"
          : isVolumeVariant
          ? "Пожалуйста, выберите подходящий объем"
          : "Пожалуйста, выберите подходящий размер",
        { icon: isVolumeVariant ? "✨" : isService ? "💼" : "📏" }
      );
      router.push(`/product/${product.id}`);
      return;
    }

    addItem({
      productId: product.id,
      title: product.title,
      price: product.price,
      oldPrice: product.oldPrice,
      currency: prod.currency || "RUB",
      image: imageUrl || "",
      selectedSize: null,
      storeId: (product as any).storeId || (prod.store as any)?.id || (prod.user?.store as any)?.id || null,
      storeName: displayName,
      storeSlug: cleanInstagram || null,
      storeAvatar: avatarSrc,
      isVerified,
      contacts: storeContacts,
    });

    toast.success(
      (t) => (
        <div className="flex items-center justify-between gap-3 w-full">
          <span className="text-xs sm:text-sm font-medium">«{product.title}» в корзине</span>
          <button
            type="button"
            onClick={() => {
              toast.dismiss(t.id);
              router.push("/cart");
            }}
            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 whitespace-nowrap active:scale-95 transition-all shadow-xs"
          >
            В корзину →
          </button>
        </div>
      ),
      { duration: 4000 }
    );
  };

  const handleCartButtonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isInCart) {
      router.push("/cart");
      return;
    }

    handleAddToCart(e);
  };

  const isTopOfWeek =
    isActiveBoosted(prod.boostedUntil) ||
    isActiveBoosted(prod.store?.boostedUntil || prod.user?.store?.boostedUntil);

  return (
    <div
      onMouseEnter={() => router.prefetch(`/product/${product.id}`)}
      onTouchStart={() => router.prefetch(`/product/${product.id}`)}
      className={`group flex flex-col overflow-hidden rounded-2xl bg-white border md:transition-all md:duration-300 md:hover:-translate-y-1 md:hover:shadow-xl cv-auto ${
        isTopOfWeek
          ? "border-amber-300/90 ring-1 ring-amber-200/70"
          : "border-gray-100"
      }`}
    >
      
      {/* 1. Шапка продавца */}
      <Link 
        href={shopHref}
        prefetch={true}
        className="flex items-center gap-2 p-3 group/header hover:bg-gray-50 transition-colors cursor-pointer"
      >
        <div className="relative h-8 w-8 overflow-hidden rounded-full bg-gray-100 border border-gray-200 shrink-0">
          {avatarSrc && !avatarError ? (
            <Image 
              src={avatarSrc} 
              alt={displayName} 
              fill 
              loader={cloudinaryLoader}
              sizes="32px"
              loading="lazy"
              className="object-cover" 
              onError={() => setAvatarError(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-100 to-orange-100 text-xs font-bold text-rose-800">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="flex flex-col overflow-hidden min-w-0">
          <div className="flex items-center gap-1 min-w-0">
            <span className="truncate text-sm font-semibold text-gray-900 group-hover/header:text-rose-700 transition-colors">
              {displayUsername}
            </span>
            {isVerified && <VerifiedBadge size="sm" />}
          </div>
          <span 
            className="truncate text-[11px] text-gray-500 flex items-center gap-0.5"
            title={storeCities && storeCities.length > 0 ? `Города доставки: ${storeCities.join(", ")}` : undefined}
          >
            {cityLabel && <><MapPin className="h-3 w-3 shrink-0 text-gray-400" /> {cityLabel}</>}
          </span>
        </div>
      </Link>

      {/* 2. Фото товара + Кнопка Избранного + Бейдж ТОП и скидки */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface/50">
        <FavoriteButton productId={product.id} />
        {(isTopOfWeek || discountPercent > 0) && (
          <div className="absolute left-2.5 top-2.5 z-10 flex flex-col items-start gap-1 pointer-events-none">
            {isTopOfWeek && (
              <span className="inline-flex items-center gap-0.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-md shadow-amber-500/30 tracking-tight">
                <Flame className="h-3 w-3 fill-current" />
                <span>ТОП недели</span>
              </span>
            )}
            {discountPercent > 0 && (
              <span className="inline-flex items-center rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-extrabold text-white shadow-md shadow-rose-600/30 tracking-tight">
                -{discountPercent}%
              </span>
            )}
          </div>
        )}
        <Link 
          href={`/product/${product.id}`} 
          prefetch={true}
          className="block h-full w-full"
          suppressHydrationWarning
        >
          {imageUrl && !imgError ? (
            <Image
              src={imageUrl}
              alt={product.title}
              fill
              loader={cloudinaryLoader}
              sizes="(max-width: 640px) 240px, (max-width: 1024px) 300px, 280px"
              priority={priority}
              loading={priority ? "eager" : "lazy"}
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              className="object-cover md:transition-transform md:duration-500 md:group-hover:scale-105"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gray-50 text-xs font-medium text-gray-400 gap-2 p-4 text-center">
              <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-300">
                <ShoppingBag className="h-5 w-5 stroke-[1.5]" />
              </div>
              <span className="line-clamp-2 max-w-[130px] text-[11px] text-gray-400">{product.title}</span>
            </div>
          )}
        </Link>
      </div>
        
      {/* 3. Инфо и кнопки */}
      <div className="flex flex-col p-4 flex-grow justify-between gap-3">
        <div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-baseline gap-2">
              <span className={`text-lg font-bold ${hasPriceDiscount ? "text-rose-600" : "text-primary"}`}>
                {(hasVariants || isService) && minVariantPrice > 0
                  ? `от ${formatPrice(minVariantPrice, prod.currency)}`
                  : formatPrice(hasVariants ? minVariantPrice : product.price, prod.currency)}
              </span>
              {displayOldPrice && (
                <span className="text-xs font-medium text-gray-400 line-through">
                  {formatPrice(displayOldPrice, prod.currency)}
                </span>
              )}
            </div>
            <AvailabilityBadge availability={prod.availability} size="xs" className="self-start" />
          </div>
          <Link href={`/product/${product.id}`} prefetch={true}>
            <h3 className="mt-1 h-[2.5rem] line-clamp-2 text-sm font-medium leading-snug text-text-main hover:text-rose-700 transition-colors">
              {product.title}
            </h3>
          </Link>

          {/* Бейджи объемов/вариантов (парфюмерия/распив) */}
          {hasVariants && (
            <div className="mt-1.5 flex flex-wrap gap-1" aria-label="Доступные объемы">
              {productVariants.slice(0, 4).map((v) => (
                <span
                  key={v.name}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-50 border border-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 leading-tight"
                >
                  <span>{v.name}</span>
                  <span className="text-[9px] text-rose-500 font-bold">· {formatPrice(v.price, prod.currency)}</span>
                </span>
              ))}
              {productVariants.length > 4 && (
                <span className="inline-block rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-400 leading-tight">
                  +{productVariants.length - 4}
                </span>
              )}
            </div>
          )}

          {/* Бейджи размеров (только если нет вариантов и есть размеры) */}
          {!hasVariants && Array.isArray(prod.sizes) && prod.sizes.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1" aria-label="Доступные размеры">
              {(prod.sizes as string[]).slice(0, 5).map((size: string) => (
                <span
                  key={size}
                  className="inline-block rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 leading-tight"
                >
                  {size}
                </span>
              ))}
              {prod.sizes.length > 5 && (
                <span className="inline-block rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-400 leading-tight">
                  +{prod.sizes.length - 5}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 mt-auto pt-1">
          <div className="flex items-center gap-1.5 w-full">
            <div className="flex-1 min-w-0">
              <ContactSellerButton
                productId={product.id}
                productName={product.title}
                productPrice={hasVariants ? minVariantPrice : product.price}
                availability={prod.availability}
                shopUsername={cleanInstagram}
                contacts={storeContacts}
                isCardView={true} 
                category={prod.category}
                categories={prod.categories}
                isService={isService}
                isVolume={isVolumeVariant}
              />
            </div>
            {!isService && (
              <button
                type="button"
                onClick={handleCartButtonClick}
                className={`h-10 w-10 shrink-0 flex items-center justify-center rounded-xl border transition-all shadow-2xs active:scale-95 ${
                  isInCart
                    ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-xs"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                }`}
                title={isInCart ? "В корзине (нажмите, чтобы открыть)" : "Добавить в корзину"}
                aria-label={isInCart ? "Перейти в корзину" : "Добавить в корзину"}
              >
                {isInCart ? (
                  <Check className="h-4 w-4 stroke-[2.5]" />
                ) : (
                  <ShoppingBag className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {cleanInstagram && (
            <Link
              href={shopHref}
              className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-gray-100 py-2.5 text-xs sm:text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors"
            >
              <Store className="h-4 w-4 shrink-0" />
              <span>В магазин</span>
            </Link>
          )}
        </div>
      </div>
      
    </div>
  );
}
