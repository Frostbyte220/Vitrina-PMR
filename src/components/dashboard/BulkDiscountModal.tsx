"use client";

import { useState, useEffect, useMemo } from "react";
import { Percent, X, RotateCcw, Loader2, Tag } from "lucide-react";
import type { Product } from "@/types";
import { formatPrice } from "@/lib/utils";

const DISCOUNT_PRESETS = [10, 15, 20, 30, 50] as const;

interface BulkDiscountModalProps {
  isOpen: boolean;
  onClose: () => void;
  allProducts: Product[];
  selectedProducts: Product[];
  onApply: (targetIds: string[], percent: number) => Promise<void>;
  isLoading: boolean;
}

/**
 * Модальное окно массового установления или снятия скидки на товары продавца.
 * Показывает предпросмотр расчёта цены на реальных товарах перед применением.
 */
export function BulkDiscountModal({
  isOpen,
  onClose,
  allProducts,
  selectedProducts,
  onApply,
  isLoading,
}: BulkDiscountModalProps) {
  const [scope, setScope] = useState<"selected" | "all">(
    selectedProducts.length > 0 ? "selected" : "all"
  );
  const [mode, setMode] = useState<"apply" | "clear">("apply");
  const [percentInput, setPercentInput] = useState<string>("15");

  useEffect(() => {
    if (isOpen) {
      setScope(selectedProducts.length > 0 ? "selected" : "all");
      setMode("apply");
    }
  }, [isOpen, selectedProducts.length]);

  const targetProducts = scope === "selected" && selectedProducts.length > 0
    ? selectedProducts
    : allProducts;

  const parsedPercent = Math.min(90, Math.max(1, Math.round(Number(percentInput) || 0)));
  const isValidPercent = mode === "clear" || (Number(percentInput) >= 1 && Number(percentInput) <= 90);

  // Примеры предпросмотра на первых 2 товарах с числовой ценой
  const previewItems = useMemo(() => {
    const priced = targetProducts.filter(
      (p) => p.price > 0 || (Array.isArray(p.variants) && p.variants.some((v) => v.price > 0))
    );
    return priced.slice(0, 2).map((p) => {
      const samplePrice =
        p.price > 0
          ? p.price
          : Math.min(...(p.variants || []).map((v) => v.price).filter((n) => n > 0));
      const basePrice =
        p.oldPrice && p.oldPrice > samplePrice ? p.oldPrice : samplePrice;

      const nextPrice =
        mode === "clear"
          ? basePrice
          : Math.max(1, Math.round(basePrice * (1 - parsedPercent / 100)));

      return {
        id: p.id,
        title: p.title,
        currency: p.currency,
        currentPrice: samplePrice,
        basePrice,
        nextPrice,
      };
    });
  }, [targetProducts, mode, parsedPercent]);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (!isValidPercent || targetProducts.length === 0) return;
    await onApply(
      targetProducts.map((p) => p.id),
      mode === "clear" ? 0 : parsedPercent
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <Percent className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Массовая скидка</h3>
              <p className="text-xs text-gray-500">
                Обновление цен сразу для нескольких товаров
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Область действия: выбранные или все */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-gray-100 p-1">
          <button
            type="button"
            disabled={selectedProducts.length === 0}
            onClick={() => setScope("selected")}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              scope === "selected" && selectedProducts.length > 0
                ? "bg-white text-gray-900 shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Выбранные ({selectedProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
              scope === "all" || selectedProducts.length === 0
                ? "bg-white text-gray-900 shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Все в списке ({allProducts.length})
          </button>
        </div>

        {/* Режим: установить скидку или снять */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode("apply")}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
              mode === "apply"
                ? "border-rose-600 bg-rose-50 text-rose-700"
                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Установить скидку</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("clear")}
            className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
              mode === "clear"
                ? "border-gray-900 bg-gray-900 text-white"
                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Снять скидки</span>
          </button>
        </div>

        {mode === "apply" ? (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Размер скидки (%)
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {DISCOUNT_PRESETS.map((preset) => {
                  const isActive = Number(percentInput) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPercentInput(String(preset))}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                        isActive
                          ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                          : "bg-white text-gray-700 border-gray-200 hover:border-rose-300 hover:bg-rose-50"
                      }`}
                    >
                      -{preset}%
                    </button>
                  );
                })}
              </div>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={percentInput}
                  onChange={(e) => setPercentInput(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 pr-10 text-sm font-semibold text-gray-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  placeholder="Напр: 25"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">
                  %
                </span>
              </div>
              <p className="mt-1 text-[11px] text-gray-500">
                Скидка считается от исходной цены — при изменении процента скидки не
                накладываются друг на друга. Товары с «Договорной ценой» пропускаются.
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3.5 text-xs text-gray-600 leading-relaxed">
            У выбранных товаров со скидкой будет восстановлена исходная цена (из поля
            «Старая цена»), а плашка <strong>-XX%</strong> уберётся.
          </div>
        )}

        {/* Предпросмотр */}
        {previewItems.length > 0 && (
          <div className="rounded-2xl border border-amber-200/70 bg-amber-50/50 p-3 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Пример расчёта
            </p>
            {previewItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="truncate text-gray-700 font-medium">{item.title}</span>
                <span className="shrink-0 font-bold text-gray-900">
                  <span className="text-gray-400 line-through mr-1.5 font-normal">
                    {formatPrice(item.basePrice, item.currency)}
                  </span>
                  <span className={mode === "apply" ? "text-rose-600" : "text-emerald-700"}>
                    {formatPrice(item.nextPrice, item.currency)}
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Кнопки действий */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading || !isValidPercent || targetProducts.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50 transition-all cursor-pointer"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {mode === "clear"
                ? `Снять скидки (${targetProducts.length})`
                : `Применить -${parsedPercent}% (${targetProducts.length})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
