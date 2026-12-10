import { z } from "zod";
import { ALL_CATEGORIES } from "@/lib/constants/categories";

export const CURRENCY_OPTIONS = [
  { code: "RUB", label: "Рубль ПМР", short: "Руб" },
  { code: "MDL", label: "Молдавский лей", short: "MDL" },
  { code: "USD", label: "Доллар США", short: "$" },
  { code: "EUR", label: "Евро", short: "€" },
] as const;

export type ProductCurrency = (typeof CURRENCY_OPTIONS)[number]["code"];

export const CATEGORIES = ALL_CATEGORIES as unknown as string[];

export const productVariantSchema = z.object({
  name: z.string().trim().min(1, "Укажите название объема или размера"),
  price: z.coerce.number().positive("Цена должна быть больше 0").max(1000000, "Цена не может превышать 1 000 000 руб."),
  oldPrice: z
    .preprocess(
      (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
      z
        .number({ message: "Введите корректное число" })
        .positive("Старая цена должна быть больше 0")
        .max(1000000, "Цена не может превышать 1 000 000 руб.")
        .nullable()
        .optional()
    )
    .optional(),

  currency: z
    .enum(["RUB", "MDL", "USD", "EUR"])
    .default("RUB")
    .optional(),
});

export type ProductVariantData = z.infer<typeof productVariantSchema>;

export const productSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Заголовок должен быть не короче 3 символов")
    .max(80, "Заголовок не должен превышать 80 символов"),
  
  description: z
    .string()
    .trim()
    .max(1000, "Описание не должно превышать 1000 символов")
    .optional()
    .or(z.literal("")),
  
  price: z
    .preprocess(
      (val) => (val === "" || val === null || val === undefined ? 0 : Number(val)),
      z
        .number({ message: "Введите корректное число" })
        .nonnegative("Цена не может быть отрицательной")
        .max(1000000, "Цена не может превышать 1 000 000 руб.")
    )
    .default(0),

  oldPrice: z
    .preprocess(
      (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
      z
        .number({ message: "Введите корректное число" })
        .positive("Старая цена должна быть больше 0")
        .max(1000000, "Цена не может превышать 1 000 000 руб.")
        .nullable()
        .optional()
    )
    .optional(),

  currency: z
    .enum(["RUB", "MDL", "USD", "EUR"])
    .default("RUB")
    .optional(),
  
  category: z
    .string()
    .optional(),

  categories: z
    .array(
      z.string().refine((val) => CATEGORIES.includes(val), "Выбрана недопустимая категория")
    )
    .optional(),

  // Добавлено поле подкатегории, чтобы бэкенд пропускал это значение в БД
  subCategory: z
    .string()
    .optional(),

  // Статус наличия («В наличии», «Под заказ», «Ожидается»)
  availability: z
    .string()
    .default("В наличии")
    .optional(),
  
  sizes: z
    .array(z.string().trim().min(1))
    .default([])
    .optional(),

  variants: z
    .array(productVariantSchema)
    .optional()
    .nullable(),

  isNegotiable: z
    .boolean()
    .optional(),

  images: z
    .array(
      z.string().url("Некорректная ссылка на изображение")
    )
    .min(1, "Добавьте хотя бы одно изображение"),
}).refine(
  (data) => {
    const hasCategory = Boolean(data.category && CATEGORIES.includes(data.category));
    const hasCategories = Boolean(data.categories && data.categories.length > 0);
    return hasCategory || hasCategories;
  },
  {
    message: "Пожалуйста, выберите хотя бы одну категорию",
    path: ["categories"],
  }
).refine(
  (data) => {
    if (data.isNegotiable === true) {
      return data.price >= 0;
    }
    const isPerfume = data.category === "Парфюмерия" || data.categories?.includes("Парфюмерия");
    const hasValidVariants = Array.isArray(data.variants) && data.variants.some((v) => v && v.price > 0);
    if (isPerfume || hasValidVariants) {
      if (data.isNegotiable === false) {
        return hasValidVariants || data.price > 0;
      }
      return hasValidVariants || data.price >= 0;
    }
    if (data.isNegotiable === false) {
      return data.price > 0;
    }
    return data.price >= 0;
  },
  {
    message: "Пожалуйста, укажите цену товара",
    path: ["price"],
  }
).refine(
  (data) => {
    if (data.isNegotiable === true || !data.oldPrice || data.price === 0) return true;
    return data.oldPrice > data.price;
  },
  {
    message: "Старая цена должна быть выше текущей цены со скидкой",
    path: ["oldPrice"],
  }
);

export const NEGOTIABLE_PRICE_CATEGORIES = ALL_CATEGORIES;

export function isNegotiablePriceAllowed(
  _category?: string | null,
  _categories?: string[] | null
): boolean {
  return true;
}

export const CLOTHING_SIZES = [
  "XXS", "XS", "S", "M", "L", "XL", "2XL", "3XL", "One Size",
  "40", "42", "44", "46", "48", "50", "52", "54", "56"
];

export const SHOE_SIZES = [
  "35", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46"
];

export const PERFUME_VOLUME_PRESETS = [
  "2 мл", "3 мл", "5 мл", "10 мл", "15 мл", "20 мл", "30 мл", "50 мл", "100 мл"
];

export const COSMETICS_VOLUME_PRESETS = [
  "10 мл", "15 мл", "30 мл", "50 мл", "75 мл", "100 мл", "150 мл", "200 мл", "250 мл", "500 мл", "50 г", "100 г"
];

export const HOUSEHOLD_CHEM_VOLUME_PRESETS = [
  "250 мл", "500 мл", "750 мл", "1 л", "1.5 л", "2 л", "3 л", "5 л", "500 г", "1 кг", "3 кг", "5 кг"
];

export const SERVICE_PRESETS = [
  "Базовый", "Стандарт", "Комплекс", "Выезд на дом", "Консультация", "За 1 час"
];

export type ProductFormData = z.infer<typeof productSchema>;
