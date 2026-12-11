"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Trash2,
  ImageOff,
  Edit,
  EyeOff,
  Eye,
  Package,
  CheckSquare,
  Copy,
  Download,
  Loader2,
  MessageCircle,
  Rocket,
  Clock,
  Flame,
  Percent,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import {
  deleteProduct,
  toggleProductStatus,
  duplicateProduct,
  bulkUpdateProductsStatus,
  bulkDeleteProducts,
  boostProductFree,
  bulkApplyDiscount,
} from "@/app/dashboard/actions";
import {
  formatBoostRemaining,
  getNextFreeBoostAt,
  isActiveBoosted,
} from "@/lib/ranking";
import type { Product } from "@/types";
import { DashboardSearch } from "@/components/dashboard/DashboardSearch";
import AddProductButton from "@/components/AddProductButton";
import { BulkDiscountModal } from "@/components/dashboard/BulkDiscountModal";
import toast from "react-hot-toast";
import { AvailabilityBadge } from "@/components/ui/AvailabilityBadge";

// ⚙️ Переключатель: false = скрыть отображение счетчиков статистики в таблице товаров (код сохранен)
const SHOW_REAL_METRICS = false;

interface ProductsTableClientProps {
  items: Product[];
  searchQuery: string;
  lastFreeBoostAt?: string | null;
  storeBoostedUntil?: string | null;
}

export function ProductsTableClient({
  items,
  searchQuery,
  lastFreeBoostAt = null,
  storeBoostedUntil = null,
}: ProductsTableClientProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const router = useRouter();
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [boostingId, setBoostingId] = useState<string | null>(null);
  const [lastBoostIso, setLastBoostIso] = useState<string | null>(lastFreeBoostAt);
  const [optimisticBoostedAt, setOptimisticBoostedAt] = useState<Record<string, string>>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setLastBoostIso(lastFreeBoostAt);
  }, [lastFreeBoostAt]);

  const nextFreeBoostAt = getNextFreeBoostAt(lastBoostIso);
  const isFreeBoostAvailable =
    !nextFreeBoostAt || (mounted && nextFreeBoostAt.getTime() <= Date.now());
  const isStoreTopActive = mounted && isActiveBoosted(storeBoostedUntil);

  // ── Optimistic Status State (моментальный отклик интерфейса 0ms) ──────────
  const [optimisticStatuses, setOptimisticStatuses] = useState<Record<string, string>>({});
  const inFlightRef = useRef<Set<string>>(new Set());

  // Синхронизация при обновлении данных с сервера (очистка временных оверрайдов)
  useEffect(() => {
    setOptimisticStatuses((prev) => {
      let changed = false;
      const next = { ...prev };
      items.forEach((p) => {
        if (next[p.id] && next[p.id] === p.status) {
          delete next[p.id];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [items]);

  const getEffectiveStatus = useCallback(
    (product: Product) => {
      return optimisticStatuses[product.id] ?? product.status ?? "Активен";
    },
    [optimisticStatuses]
  );

  // ── Bulk selection state ──────────────────────────────────────────────────
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkLoading, setIsBulkLoading] = useState(false);
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);

  const allSelected = items.length > 0 && selectedIds.size === items.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < items.length;

  const toggleSelectAll = useCallback(() => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((p) => p.id)));
    }
  }, [allSelected, items]);

  const toggleSelectOne = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // ── Single-item actions ───────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        "Вы уверены, что хотите удалить этот товар? (Он будет перемещен в удаленные)"
      )
    ) {
      return;
    }
    setDeletingId(id);
    try {
      const result = await deleteProduct(id);
      if (result?.error) alert(result.error);
    } catch {
      alert("Ошибка при удалении");
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    if (inFlightRef.current.has(id)) return;

    const currentEffective = optimisticStatuses[id] ?? currentStatus ?? "Активен";
    const nextStatus = currentEffective === "Активен" ? "Скрыт" : "Активен";

    // ⚡ Моментальный отклик интерфейса (0ms)
    setOptimisticStatuses((prev) => ({
      ...prev,
      [id]: nextStatus,
    }));

    toast.success(nextStatus === "Активен" ? "Товар опубликован" : "Товар скрыт", {
      id: `status-${id}`,
      duration: 1500,
    });

    inFlightRef.current.add(id);

    try {
      const result = await toggleProductStatus(id, currentEffective, nextStatus);
      if (result && !result.success) {
        // Откат при ошибке сервера
        setOptimisticStatuses((prev) => ({
          ...prev,
          [id]: currentEffective,
        }));
        toast.error(result.error || "Ошибка при обновлении статуса", {
          id: `status-${id}`,
        });
      }
    } catch {
      // Откат при сетевой ошибке
      setOptimisticStatuses((prev) => ({
        ...prev,
        [id]: currentEffective,
      }));
      toast.error("Ошибка сети при обновлении статуса", {
        id: `status-${id}`,
      });
    } finally {
      inFlightRef.current.delete(id);
    }
  };

  const handleDuplicate = async (id: string) => {
    setDuplicatingId(id);
    try {
      const result = await duplicateProduct(id);
      if (result.success) {
        toast.success("Копия товара создана (со статусом «Скрыт»)");
      } else {
        toast.error(result.error ?? "Не удалось создать копию товара");
      }
    } catch {
      toast.error("Ошибка при дублировании товара");
    } finally {
      setDuplicatingId(null);
    }
  };

  // ── CSV Export ────────────────────────────────────────────────────────────
  const handleExportCSV = () => {
    if (items.length === 0) {
      toast.error("Нет товаров для экспорта");
      return;
    }

    try {
      const headers = [
        "ID",
        "Название",
        "Категория",
        "Подкатегория",
        "Цена (руб)",
        "Старая цена (руб)",
        "Статус",
        "Наличие",
        "Просмотры",
        "Клики (контакты)",
        "Размеры",
        "Фотографии",
      ];

      const escapeCSV = (val: string | number | null | undefined) => {
        if (val === null || val === undefined) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      const rows = items.map((p) => [
        escapeCSV(p.id),
        escapeCSV(p.title),
        escapeCSV(p.category),
        escapeCSV(p.subCategory || ""),
        escapeCSV(p.price),
        escapeCSV(p.oldPrice || ""),
        escapeCSV(getEffectiveStatus(p)),
        escapeCSV(p.availability || "В наличии"),
        escapeCSV(p.viewsCount || 0),
        escapeCSV(p.contactClicksCount || 0),
        escapeCSV(Array.isArray(p.sizes) ? p.sizes.join(", ") : ""),
        escapeCSV(Array.isArray(p.images) ? p.images.join("; ") : ""),
      ]);

      const csvContent =
        "\uFEFF" +
        [headers.map((h) => `"${h}"`).join(";"), ...rows.map((r) => r.join(";"))].join("\r\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      link.setAttribute("href", url);
      link.setAttribute("download", `vitrina-pmr-products-${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Экспортировано ${items.length} товаров в CSV`);
    } catch (err) {
      console.error("Ошибка при экспорте CSV:", err);
      toast.error("Не удалось экспортировать CSV");
    }
  };

  // ── Bulk actions ──────────────────────────────────────────────────────────
  const handleBoostFree = async (product: Product) => {
    if (boostingId) return;
    if (getEffectiveStatus(product) !== "Активен") {
      toast.error("Сначала опубликуйте товар, чтобы поднять его в топ");
      return;
    }
    if (!isFreeBoostAvailable && nextFreeBoostAt) {
      toast.error(`Бесплатное поднятие будет доступно через ${formatBoostRemaining(nextFreeBoostAt)}`);
      return;
    }

    setBoostingId(product.id);
    try {
      const result = await boostProductFree(product.id);
      if (result.success) {
        setLastBoostIso(result.bumpedAt);
        setOptimisticBoostedAt((prev) => ({ ...prev, [product.id]: result.bumpedAt }));
        toast.success("🚀 Товар поднят наверх каталога! Следующее бесплатное поднятие через 3 дня", {
          duration: 4000,
        });
      } else {
        if (result.nextBoostAt) {
          // Синхронизируем локальный таймер при рассинхроне
          const nextTs = new Date(result.nextBoostAt).getTime();
          const lastTs = nextTs - 72 * 60 * 60 * 1000;
          setLastBoostIso(new Date(lastTs).toISOString());
        }
        toast.error(result.error);
      }
    } catch {
      toast.error("Не удалось поднять товар");
    } finally {
      setBoostingId(null);
    }
  };

  const handleBulkPublish = async () => {
    const ids = [...selectedIds];
    if (ids.length === 0) return;

    // Моментальное оптимистичное обновление
    setOptimisticStatuses((prev) => {
      const next = { ...prev };
      ids.forEach((id) => {
        next[id] = "Активен";
      });
      return next;
    });
    setSelectedIds(new Set());
    setIsBulkLoading(true);
    try {
      const result = await bulkUpdateProductsStatus(ids, "Активен");
      if (result.success) {
        toast.success(`Опубликовано товаров: ${result.count}`);
      } else {
        toast.error(result.error ?? "Ошибка при публикации");
      }
    } catch {
      toast.error("Ошибка при публикации");
    } finally {
      setIsBulkLoading(false);
    }
  };

  const handleBulkHide = async () => {
    const ids = [...selectedIds];
    if (ids.length === 0) return;

    // Моментальное оптимистичное обновление
    setOptimisticStatuses((prev) => {
      const next = { ...prev };
      ids.forEach((id) => {
        next[id] = "Скрыт";
      });
      return next;
    });
    setSelectedIds(new Set());
    setIsBulkLoading(true);
    try {
      const result = await bulkUpdateProductsStatus(ids, "Скрыт");
      if (result.success) {
        toast.success(`Скрыто товаров: ${result.count}`);
      } else {
        toast.error(result.error ?? "Ошибка при скрытии");
      }
    } catch {
      toast.error("Ошибка при скрытии");
    } finally {
      setIsBulkLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (
      !window.confirm(
        `Удалить ${selectedIds.size} товаров? Они будут перемещены в удалённые.`
      )
    ) {
      return;
    }
    setIsBulkLoading(true);
    try {
      const result = await bulkDeleteProducts([...selectedIds]);
      if (result.success) {
        toast.success(`Удалено товаров: ${result.count}`);
        setSelectedIds(new Set());
      } else {
        toast.error(result.error ?? "Ошибка при удалении");
      }
    } catch {
      toast.error("Ошибка при удалении");
    } finally {
      setIsBulkLoading(false);
    }
  };

  const handleBulkDiscount = async (targetIds: string[], percent: number) => {
    setIsBulkLoading(true);
    try {
      const result = await bulkApplyDiscount(targetIds, percent);
      if (result.success) {
        if (result.updatedCount === 0) {
          toast("Нет подходящих товаров для изменения скидки", { icon: "ℹ️" });
        } else if (percent === 0) {
          toast.success(`Скидки сняты у товаров: ${result.updatedCount}`);
        } else {
          toast.success(`Скидка -${percent}% применена к товарам: ${result.updatedCount}`);
        }
        setIsDiscountModalOpen(false);
        setSelectedIds(new Set());
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Ошибка при обновлении скидок");
    } finally {
      setIsBulkLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full min-w-0">
      {/* ── ПАНЕЛЬ ИНСТРУМЕНТОВ ────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-100 shadow-sm w-full min-w-0">
        <div className="w-full sm:max-w-xs">
          <DashboardSearch initialQuery={searchQuery} />
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => setIsDiscountModalOpen(true)}
              title="Массово установить или снять скидки"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 shadow-xs cursor-pointer"
            >
              <Percent className="h-4 w-4 text-rose-600 shrink-0" />
              <span>Скидки</span>
            </button>
          )}
          <button
            onClick={handleExportCSV}
            title="Экспорт каталога в CSV (Excel)"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900 shadow-xs"
          >
            <Download className="h-4 w-4 text-gray-500 shrink-0" />
            <span>Экспорт CSV</span>
          </button>
          <div className="flex-1 sm:flex-initial">
            <AddProductButton />
          </div>
        </div>
      </div>

      {/* ── БАННЕР БЕСПЛАТНОГО ПОДНЯТИЯ РАЗ В 3 ДНЯ ─────────────────────────── */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-3.5 sm:px-5 sm:py-3.5 shadow-2xs ${
          isFreeBoostAvailable
            ? "bg-gradient-to-r from-amber-50 via-orange-50/70 to-rose-50/50 border-amber-200/80"
            : "bg-gray-50/80 border-gray-200"
        }`}
      >
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isFreeBoostAvailable
                ? "bg-amber-500 text-white shadow-xs"
                : "bg-gray-200 text-gray-500"
            }`}
          >
            {isFreeBoostAvailable ? <Rocket className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs sm:text-sm font-bold text-gray-900" suppressHydrationWarning>
                {isFreeBoostAvailable
                  ? "Бесплатное поднятие в топ доступно!"
                  : mounted && nextFreeBoostAt
                  ? `Следующее бесплатное поднятие через ${formatBoostRemaining(nextFreeBoostAt)}`
                  : "Бесплатное поднятие (раз в 3 дня)"}
              </p>
              {isStoreTopActive && storeBoostedUntil && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                  <Flame className="h-3 w-3 text-amber-600" />
                  ТОП-магазин до {new Date(storeBoostedUntil).toLocaleDateString("ru-RU")}
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-gray-600 mt-0.5" suppressHydrationWarning>
              {isFreeBoostAvailable
                ? "Раз в 3 дня можно бесплатно поднять 1 товар наверх ленты. Нажмите «Поднять ↑» у нужного товара."
                : mounted && nextFreeBoostAt
                ? `Вы уже поднимали товар недавно — доступ откроется ${nextFreeBoostAt.toLocaleDateString("ru-RU")} в ${nextFreeBoostAt.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}.`
                : "Проверяем доступность бесплатного поднятия..."}
            </p>
          </div>
        </div>
      </div>

      {/* ── МОБИЛЬНЫЙ ВИД: КАРТОЧКИ ТОВАРОВ (md:hidden) ────────────────────── */}
      <div className="md:hidden flex flex-col gap-3 w-full min-w-0">
        {items.length > 0 ? (
          <>
            {/* Панель «Выбрать все» на мобильных */}
            <div className="flex items-center justify-between rounded-xl bg-white border border-gray-100 px-4 py-2.5 shadow-xs text-xs font-medium text-gray-600">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 cursor-pointer accent-blue-600"
                />
                <span>Выбрать все товары</span>
              </label>
              <span className="text-gray-400">
                {selectedIds.size > 0 ? `Выбрано: ${selectedIds.size} из ${items.length}` : `Всего: ${items.length}`}
              </span>
            </div>

            {/* Список карточек */}
            {items.map((product) => {
              const imageUrl = product.images?.[0];
              const effectiveStatus = getEffectiveStatus(product);
              const isActive = effectiveStatus === "Активен";
              const isSelected = selectedIds.has(product.id);
              const isDuplicating = duplicatingId === product.id;
              const isBoosting = boostingId === product.id;
              const isTopPinned = isActiveBoosted(product.boostedUntil);
              const effectiveLastBoost = optimisticBoostedAt[product.id] ?? product.lastBoostedAt;
              const hasDiscount = product.price > 0 && product.oldPrice && product.oldPrice > product.price;

              return (
                <div
                  key={product.id}
                  className={`flex flex-col gap-3 rounded-2xl border bg-white p-3.5 shadow-sm transition-all ${
                    isSelected ? "border-blue-400 bg-blue-50/25 ring-1 ring-blue-400" : "border-gray-100"
                  }`}
                >
                  {/* Верхняя строка: Чекбокс, Фото, Название, Статус */}
                  <div className="flex items-start gap-3">
                    <div className="pt-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(product.id)}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 cursor-pointer accent-blue-600"
                        aria-label={`Выбрать ${product.title}`}
                      />
                    </div>

                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={product.title}
                          fill
                          className="object-cover"
                          sizes="56px"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ImageOff className="h-5 w-5 text-gray-400" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1.5">
                        <h3 className="font-semibold text-gray-900 text-sm line-clamp-2 leading-snug">
                          {product.title}
                        </h3>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {effectiveStatus}
                          </span>
                          {isTopPinned && product.boostedUntil && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              <Flame className="h-2.5 w-2.5 text-amber-600" />
                              ТОП до {new Date(product.boostedUntil).toLocaleDateString("ru-RU")}
                            </span>
                          )}
                          <AvailabilityBadge availability={product.availability} size="xs" />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 flex-wrap">
                        <span className="truncate">{product.categories && product.categories.length > 0 ? product.categories.join(", ") : product.category}</span>
                        {product.subCategory && (
                          <>
                            <span>•</span>
                            <span className="truncate">{product.subCategory}</span>
                          </>
                        )}
                        {effectiveLastBoost && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                            ↑ Поднят {new Date(effectiveLastBoost).toLocaleDateString("ru-RU")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Средняя строка: Цена, скидка и размеры/варианты */}
                  <div className="flex items-center justify-between border-t border-gray-50 pt-2.5">
                    <div className="flex items-baseline gap-2">
                      {Array.isArray(product.variants) && product.variants.length > 0 ? (
                        <span className="text-base font-bold text-gray-900">
                          от {formatPrice(Math.min(...product.variants.map((v) => v.price).filter((p) => p > 0)) || product.price, product.currency)}
                        </span>
                      ) : (
                        <>
                          <span className={`text-base font-bold ${hasDiscount ? "text-rose-600" : "text-gray-900"}`}>
                            {formatPrice(product.price, product.currency)}
                          </span>
                          {hasDiscount && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-gray-400 line-through">
                                {formatPrice(product.oldPrice!, product.currency)}
                              </span>
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                -{Math.round(((product.oldPrice! - product.price) / product.oldPrice!) * 100)}%
                              </span>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {Array.isArray(product.variants) && product.variants.length > 0 ? (
                      <span className="text-[11px] font-medium text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
                        {product.variants.length} вар.
                      </span>
                    ) : (
                      product.sizes && product.sizes.length > 0 && (
                        <span className="text-[11px] text-gray-500 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-100">
                          {product.sizes.length} разм.
                        </span>
                      )
                    )}
                  </div>

                  {/* Статистика: Просмотры и Клики (сохранена, отображается при SHOW_REAL_METRICS = true) */}
                  {SHOW_REAL_METRICS && (
                    <div className="flex items-center gap-2 border-t border-gray-50 pt-2">
                      <div
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-semibold"
                        title="Просмотры товара"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{product.viewsCount || 0} просмотров</span>
                      </div>
                      <div
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-semibold"
                        title="Переходы в мессенджеры и звонки"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{product.contactClicksCount || 0} обращений</span>
                      </div>
                    </div>
                  )}

                  {/* Нижняя панель действий */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleToggleStatus(product.id, effectiveStatus)}
                        className="inline-flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900 px-2 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                        title={isActive ? "Скрыть товар" : "Показать товар"}
                      >
                        {isActive ? <EyeOff className="h-4 w-4 text-gray-500" /> : <Eye className="h-4 w-4 text-green-600" />}
                        <span>{isActive ? "Скрыть" : "Показать"}</span>
                      </button>

                      {isActive && (
                        <button
                          type="button"
                          onClick={() => handleBoostFree(product)}
                          disabled={Boolean(boostingId) || !isFreeBoostAvailable}
                          title={
                            isFreeBoostAvailable
                              ? "Бесплатно поднять товар наверх каталога (раз в 3 дня)"
                              : `Доступно через ${formatBoostRemaining(nextFreeBoostAt!)}`
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                            isFreeBoostAvailable
                              ? "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 active:scale-95 cursor-pointer"
                              : "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"
                          }`}
                        >
                          {isBoosting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
                          ) : (
                            <Rocket className="h-3.5 w-3.5" />
                          )}
                          <span>Поднять ↑</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDuplicate(product.id)}
                        disabled={isDuplicating}
                        title="Создать копию"
                        className="rounded-lg p-2 text-gray-500 hover:bg-amber-50 hover:text-amber-600 transition-colors disabled:opacity-50"
                      >
                        {isDuplicating ? (
                          <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>

                      <Link
                        href={`/dashboard/edit/${product.id}`}
                        className="rounded-lg p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        title="Редактировать"
                      >
                        <Edit className="h-4 w-4" />
                      </Link>

                      <button
                        onClick={() => handleDelete(product.id)}
                        disabled={deletingId === product.id}
                        className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        title="Удалить"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        ) : (
          /* Мобильный красивый пустой статус */
          <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm w-full">
            <div className="flex flex-col items-center justify-center gap-3">
              <div className="p-3 bg-gray-50 text-gray-400 rounded-2xl">
                <Package className="h-8 w-8 text-gray-300" />
              </div>
              <div>
                <p className="font-semibold text-gray-800 text-sm">Товары не найдены</p>
                <p className="text-xs text-gray-400 mt-1">
                  {searchQuery ? "Попробуйте изменить поисковый запрос" : "Добавьте свой первый товар кнопкой выше"}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── ДЕСКТОПНЫЙ ВИД: ТАБЛИЦА (hidden md:block) ───────────────────────── */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm w-full">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50/50 text-xs uppercase text-gray-500">
              <tr>
                <th className="w-12 px-4 py-4">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected;
                    }}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 cursor-pointer accent-blue-600"
                    aria-label="Выбрать все"
                  />
                </th>
                <th className="px-6 py-4 font-semibold">Товар</th>
                <th className="px-6 py-4 font-semibold">Категория</th>
                <th className="px-6 py-4 font-semibold">Цена</th>
                <th className="px-6 py-4 font-semibold">Статус</th>
                {SHOW_REAL_METRICS && <th className="px-6 py-4 font-semibold">Статистика</th>}
                <th className="px-6 py-4 text-right font-semibold">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.length > 0 ? (
                items.map((product) => {
                  const imageUrl = product.images?.[0];
                  const effectiveStatus = getEffectiveStatus(product);
                  const isActive = effectiveStatus === "Активен";
                  const isSelected = selectedIds.has(product.id);
                  const isDuplicating = duplicatingId === product.id;
                  const isBoosting = boostingId === product.id;
                  const isTopPinned = isActiveBoosted(product.boostedUntil);
                  const effectiveLastBoost = optimisticBoostedAt[product.id] ?? product.lastBoostedAt;

                  return (
                    <tr
                      key={product.id}
                      className={`transition-colors hover:bg-gray-50/30 ${isSelected ? "bg-blue-50/40" : ""}`}
                    >
                      <td className="w-12 px-4 py-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(product.id)}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 cursor-pointer accent-blue-600"
                          aria-label={`Выбрать ${product.title}`}
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                            {imageUrl ? (
                              <Image
                                src={imageUrl}
                                alt={product.title}
                                fill
                                className="object-cover"
                                sizes="48px"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <ImageOff className="h-4 w-4 text-gray-400" />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 line-clamp-1">{product.title}</div>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <span>ID: {product.id.slice(0, 8)}</span>
                              {effectiveLastBoost && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                                  ↑ Поднят {new Date(effectiveLastBoost).toLocaleDateString("ru-RU")}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-gray-900">{product.categories && product.categories.length > 0 ? product.categories.join(", ") : product.category}</span>
                          {product.subCategory && (
                            <span className="text-xs text-gray-500">{product.subCategory}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span
                            className={`font-semibold ${product.price > 0 && product.oldPrice && product.oldPrice > product.price ? "text-rose-600" : "text-gray-900"}`}
                          >
                            {formatPrice(product.price, product.currency)}
                          </span>
                          {product.price > 0 && product.oldPrice && product.oldPrice > product.price && (
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-xs text-gray-400 line-through">
                                {formatPrice(product.oldPrice, product.currency)}
                              </span>
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                -{Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)}%
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isActive
                                ? "bg-green-100 text-green-800"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {effectiveStatus}
                          </span>
                          {isTopPinned && product.boostedUntil && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              <Flame className="h-3 w-3 text-amber-600" />
                              ТОП до {new Date(product.boostedUntil).toLocaleDateString("ru-RU")}
                            </span>
                          )}
                          <AvailabilityBadge availability={product.availability} size="xs" />
                        </div>
                      </td>
                      {SHOW_REAL_METRICS && (
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold"
                              title="Просмотры товара"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{product.viewsCount || 0}</span>
                            </div>
                            <div
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold"
                              title="Переходы в контакты (Telegram/Viber/Instagram/Телефон)"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>{product.contactClicksCount || 0}</span>
                            </div>
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isActive && (
                            <button
                              type="button"
                              onClick={() => handleBoostFree(product)}
                              disabled={Boolean(boostingId) || !isFreeBoostAvailable}
                              title={
                                isFreeBoostAvailable
                                  ? "Бесплатно поднять товар наверх каталога (раз в 3 дня)"
                                  : `Доступно через ${formatBoostRemaining(nextFreeBoostAt!)}`
                              }
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                                isFreeBoostAvailable
                                  ? "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 active:scale-95 cursor-pointer"
                                  : "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"
                              }`}
                            >
                              {isBoosting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
                              ) : (
                                <Rocket className="h-3.5 w-3.5" />
                              )}
                              <span>Поднять ↑</span>
                            </button>
                          )}

                          <button
                            onClick={() => handleToggleStatus(product.id, effectiveStatus)}
                            title={isActive ? "Скрыть товар" : "Показать товар"}
                            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                          >
                            {isActive ? <EyeOff className="h-4 w-4 text-gray-500" /> : <Eye className="h-4 w-4 text-green-600" />}
                          </button>

                          <button
                            onClick={() => handleDuplicate(product.id)}
                            disabled={isDuplicating}
                            title="Создать копию товара"
                            className="rounded-lg p-2 text-gray-400 hover:bg-amber-50 hover:text-amber-600 transition-colors disabled:opacity-50"
                          >
                            {isDuplicating ? (
                              <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>

                          <Link
                            href={`/dashboard/edit/${product.id}`}
                            className="rounded-lg p-2 text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                            title="Редактировать"
                          >
                            <Edit className="h-4 w-4" />
                          </Link>

                          <button
                            onClick={() => handleDelete(product.id)}
                            disabled={deletingId === product.id}
                            className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Удалить"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <Package className="h-8 w-8 text-gray-300" />
                      <p>Товары не найдены</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── ПЛАВАЮЩАЯ ПАНЕЛЬ МАССОВЫХ ДЕЙСТВИЙ ─────────────────────────────── */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-20 md:bottom-8 left-1/2 z-50 -translate-x-1/2 w-[calc(100%-2rem)] max-w-lg">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-gray-900 px-4 py-3 shadow-2xl text-white text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-blue-400 shrink-0" />
              <span className="font-medium text-gray-300">
                Выбрано: <span className="text-white font-bold">{selectedIds.size}</span>
              </span>
            </div>
            
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setIsDiscountModalOpen(true)}
                disabled={isBulkLoading}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 sm:px-3 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 transition-colors font-medium cursor-pointer"
              >
                <Percent className="h-3.5 w-3.5" />
                <span>Скидка</span>
              </button>
              <button
                onClick={handleBulkPublish}
                disabled={isBulkLoading}
                className="rounded-lg px-2.5 sm:px-3 py-1.5 bg-green-600 hover:bg-green-500 disabled:opacity-50 transition-colors font-medium"
              >
                Опубликовать
              </button>
              <button
                onClick={handleBulkHide}
                disabled={isBulkLoading}
                className="rounded-lg px-2.5 sm:px-3 py-1.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 transition-colors font-medium"
              >
                Скрыть
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={isBulkLoading}
                className="rounded-lg px-2.5 sm:px-3 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 transition-colors font-medium"
              >
                Удалить
              </button>
              <button
                onClick={() => setSelectedIds(new Set())}
                disabled={isBulkLoading}
                className="rounded-lg p-1 text-gray-400 hover:text-white transition-colors"
                title="Снять выделение"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Модалка массовой скидки */}
      <BulkDiscountModal
        isOpen={isDiscountModalOpen}
        onClose={() => !isBulkLoading && setIsDiscountModalOpen(false)}
        allProducts={items}
        selectedProducts={items.filter((p) => selectedIds.has(p.id))}
        onApply={handleBulkDiscount}
        isLoading={isBulkLoading}
      />
    </div>
  );
}
