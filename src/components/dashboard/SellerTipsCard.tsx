"use client";

import { useState } from "react";
import {
  Lightbulb,
  ChevronDown,
  Camera,
  Tag,
  Layers,
  Sparkles,
  ArrowUpCircle,
  Flame,
} from "lucide-react";

interface SellerTipsCardProps {
  /** Открыта ли карточка с подсказками по умолчанию */
  defaultOpen?: boolean;
  className?: string;
}

/**
 * Интерактивная памятка для продавцов: пошаговое добавление товара
 * и объяснение категорий с вариативным объёмом, размерами и ценой.
 */
export function SellerTipsCard({
  defaultOpen = false,
  className = "",
}: SellerTipsCardProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div
      className={`rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-rose-50/40 shadow-2xs overflow-hidden ${className}`}
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 text-left hover:bg-amber-50/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Lightbulb className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-gray-900">
              Подсказки для продавцов: как добавлять товары
            </h2>
            <p className="text-xs text-gray-500 truncate">
              Добавление товаров, вариативные объёмы, «ТОП недели» и «Товары недели»
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-800 shrink-0">
          <span className="hidden sm:inline">{isOpen ? "Свернуть" : "Открыть"}</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-amber-200/60 px-4 py-4 sm:px-5 sm:py-5 space-y-5 bg-white/70">
          {/* Блок 1: Как добавить товар */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
              Как правильно добавить товар
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-gray-100 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 mb-1">
                  <Tag className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>1. Название, цена и скидка</span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Пишите понятное название (тип товара + бренд/модель). Если есть акция,
                  укажите <strong>старую цену</strong> — в каталоге появится красная
                  плашка <span className="font-semibold text-rose-600">-XX%</span>. Если
                  цена зависит от заказа, включите переключатель{" "}
                  <strong>«🤝 Договорная цена»</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 mb-1">
                  <Layers className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>2. Категории и подкатегории</span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Можно выбрать до <strong>3 категорий</strong> и нужные подкатегории
                  (например, <em>Одежда → Водолазки</em> или{" "}
                  <em>Для дома → Жалюзи / Сетки плиссе</em>). Чем точнее выбрана
                  подкатегория, тем чаще покупатели находят товар через каталог.
                </p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 mb-1">
                  <Camera className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>3. Фотографии и описание</span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Загрузите до <strong>10 фото</strong> — первое изображение становится
                  обложкой в каталоге. В описании укажите материал, замеры, состав и
                  условия доставки. Для переноса строки используйте{" "}
                  <kbd className="rounded bg-gray-100 px-1 py-0.5 text-[10px] font-semibold">
                    Ctrl + Enter
                  </kbd>
                  .
                </p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 mb-1">
                  <ArrowUpCircle className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>4. Наличие и поднятие в топ</span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Отмечайте актуальное наличие (<em>В наличии</em>, <em>Под заказ</em>,{" "}
                  <em>Ожидается</em>). После публикации в разделе{" "}
                  <strong>«Мои товары»</strong> раз в <strong>72 часа</strong> можно
                  бесплатно нажать <strong>«Поднять ↑»</strong>, чтобы вернуть товар наверх
                  ленты.
                </p>
              </div>
            </div>
          </div>

          {/* Блок 2: Категории с вариативным объёмом и ценой */}
          <div className="rounded-xl border border-purple-200/80 bg-purple-50/50 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4 text-purple-600 shrink-0" />
              <h3 className="text-sm font-bold text-gray-900">
                Категории с вариативным объёмом и разной ценой
              </h3>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed mb-3">
              Не нужно создавать отдельные карточки для одного и того же товара разного
              объёма — добавьте все варианты внутри одной карточки:
            </p>
            <ul className="space-y-2 text-xs text-gray-700">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-purple-500 shrink-0" />
                <span>
                  <strong>Парфюмерия, Косметика и Бытовая химия:</strong> при выборе этих
                  категорий (или подкатегории «Бытовая химия») появляется блок{" "}
                  <strong>«Объёмы и цены»</strong> (например:{" "}
                  <em>10 мл — 220 руб</em>, <em>50 мл — 650 руб</em>,{" "}
                  <em>250 мл — 127 руб</em>). Для каждого объёма можно задать отдельную
                  цену и <strong>старую цену</strong> (тогда на фото отобразится скидка{" "}
                  <span className="font-semibold text-rose-600">-XX%</span>). В каталоге
                  покажется минимальная цена <strong>«от ... Руб»</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-teal-500 shrink-0" />
                <span>
                  <strong>Услуги:</strong> открывается блок{" "}
                  <strong>«Прайс-лист / Варианты услуги»</strong> — можно добавить
                  отдельные позиции с разными ценами (например: <em>Диван прямой</em>,{" "}
                  <em>Диван угловой</em>, <em>Полировка фар</em>).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-500 shrink-0" />
                <span>
                  <strong>Одежда и Обувь:</strong> автоматически появляются быстрые
                  кнопки размеров (<code>XS–3XL</code>, <code>36–45</code> или ввод своих
                  размеров).
                </span>
              </li>
            </ul>
          </div>

          {/* Блок 3: ТОП недели и Товары недели */}
          <div className="rounded-xl border border-amber-200/90 bg-gradient-to-br from-amber-50/80 to-orange-50/50 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="h-4 w-4 text-amber-600 fill-amber-500 shrink-0" />
              <h3 className="text-sm font-bold text-gray-900">
                Как попасть в «ТОП недели» и «Товары недели»
              </h3>
            </div>
            <ul className="space-y-2 text-xs text-gray-700">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>
                  <strong>Статус «ТОП недели» для магазина:</strong> ваш магазин
                  попадает в отдельную вкладку <strong>«Топ недели»</strong>,
                  поднимается выше остальных в списке магазинов, а все ваши товары
                  получают золотую рамку и плашку <strong>«🔥 ТОП недели»</strong>.
                  Чтобы получить статус на 7 дней бесплатно — отметьте{" "}
                  <strong>e-vitrina.com</strong> у себя в Stories!
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-orange-500 shrink-0" />
                <span>
                  <strong>Рубрика «Товары недели» на главной:</strong> специальный блок
                  вверху главной витрины (до 4 товаров от разных магазинов). В него
                  автоматически попадают самые свежие или недавно поднятые кнопкой{" "}
                  <strong>«Поднять ↑»</strong> товары из ТОП-магазинов, а также
                  отдельно закреплённые позиции.
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
