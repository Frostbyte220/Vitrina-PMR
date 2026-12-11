"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath, revalidateTag } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { productSchema } from "@/lib/validations/product";
import bcrypt from "bcryptjs";
import { deleteProductImagesFromCloudinary } from "@/lib/cloudinaryServer";
import {
  FREE_BOOST_COOLDOWN_MS,
  formatBoostRemaining,
  getNextFreeBoostAt,
} from "@/lib/ranking";

// Делаем аргументы гибкими: принимаем любые варианты передачи данных от формы
export async function createProduct(arg1: any, arg2?: any) {
  try {
    // 🔥 УМНЫЙ ПОИСК FORMDATA 🔥
    const formData = (arg2 instanceof FormData) ? arg2 : arg1;

    // Защита от дурака: если formData всё равно не найдена
    if (!formData || typeof formData.get !== 'function') {
      console.error("❌ ОШИБКА: FormData не получена сервером");
      return { error: "Не удалось получить данные формы" };
    }

    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id && !session?.user?.email) {
      return { error: "Не авторизован" };
    }

    const user = await prisma.user.findFirst({
      where: session.user.id
        ? { id: session.user.id }
        : session.user.email
        ? { email: session.user.email }
        : undefined,
    });
    
    if (!user) {
      return { error: "Магазин (пользователь) не найден в базе данных" };
    }

    const formCategories = formData.getAll("categories").filter(Boolean) as string[];
    const formCategory = (formData.get("category") as string) || (formCategories[0] ?? "Обувь");

    const rawData = {
      title: formData.get("title"),
      price: formData.get("price"),
      description: formData.get("description") || "",
      category: formCategory,
      categories: formCategories.length > 0 ? formCategories : [formCategory],
      currency: (formData.get("currency") as string) || "RUB",
      images: formData.getAll("images").filter(Boolean),
    };

    const imageStr = formData.get("image");
    if (imageStr && typeof imageStr === "string" && rawData.images.length === 0) {
      rawData.images = [imageStr];
    } else if (rawData.images.length === 0) {
      rawData.images = ["https://via.placeholder.com/400?text=Нет+фото"];
    }

    const validatedFields = productSchema.safeParse(rawData);

    if (!validatedFields.success) {
      console.error("❌ ОШИБКА ВАЛИДАЦИИ ФОРМЫ:", validatedFields.error.flatten().fieldErrors);
      return {
        errors: validatedFields.error.flatten().fieldErrors,
        message: "Заполните форму корректно",
      };
    }

    const { title, price, currency, description, category, images } = validatedFields.data;

    // 👇 ДОБАВЛЕНО: Достаем subCategory из формы
    const subCategoryStr = formData.get("subCategory");
    const subCategory = typeof subCategoryStr === "string" && subCategoryStr.trim() !== "" 
      ? subCategoryStr 
      : null;

    const primaryCat = validatedFields.data.category || validatedFields.data.categories?.[0] || "Разное";
    const catsList = validatedFields.data.categories && validatedFields.data.categories.length > 0
      ? validatedFields.data.categories
      : [primaryCat];

    await prisma.product.create({
      data: {
        title,
        price,
        currency: currency || "RUB",
        images,
        description: description || null,
        category: primaryCat,
        categories: catsList,
        subCategory, // <-- Передаем в БД
        status: "Активен",
        availability: (formData.get("availability") as string) || "В наличии",
        userId: user.id, 
      },
    });

    console.log("✅ ТОВАР УСПЕШНО СОЗДАН В БАЗЕ!");
    revalidateTag("products");

    revalidatePath("/dashboard", "layout");
    revalidatePath("/", "layout");
    
    return { success: true };
  } catch (error) {
    console.error("Ошибка при создании товара:", error);
    return { error: "Внутренняя ошибка сервера при создании товара" };
  }
}

export async function deleteProduct(id: string) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id && !session?.user?.email) {
      return { success: false, error: "Не авторизован" };
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: { user: true }
    });

    if (!product) {
      return { success: false, error: "Товар не найден" };
    }

    const isOwner = (session.user.id && product.userId === session.user.id) || 
                    (session.user.email && product.user?.email === session.user.email);

    if (!isOwner) {
      return { success: false, error: "У вас нет прав на удаление этого товара" };
    }

    // 🔥 Удаляем фото товара из Cloudinary для освобождения места
    if (product.images && product.images.length > 0) {
      try {
        await deleteProductImagesFromCloudinary(product.images);
      } catch (cloudErr) {
        console.error("Ошибка при удалении фото из Cloudinary:", cloudErr);
      }
    }

    // 🔥 МЯГКОЕ УДАЛЕНИЕ (Soft Delete)
    await prisma.product.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: "Удален",
        images: [],
      },
    });

    revalidatePath("/dashboard", "layout");
    revalidatePath("/", "layout");
    revalidateTag("products");
    
    return { success: true };
  } catch (error) {
    console.error("Ошибка при удалении товара:", error);
    return { success: false, error: "Внутренняя ошибка сервера при удалении товара" };
  }
}

export async function toggleProductStatus(id: string, currentStatus?: string, targetStatus?: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Не авторизован" };
    }

    const newStatus = targetStatus ?? (currentStatus === "Активен" ? "Скрыт" : "Активен");

    const result = await prisma.product.updateMany({
      where: {
        id,
        userId: session.user.id,
        deletedAt: null,
      },
      data: { status: newStatus },
    });

    if (result.count === 0) {
      return { success: false, error: "Товар не найден или у вас нет прав" };
    }

    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/products", "layout");
    revalidateTag("products");
    revalidatePath("/", "layout");

    return { success: true, newStatus };
  } catch (error) {
    console.error("Ошибка при обновлении статуса:", error);
    return { success: false, error: "Не удалось обновить статус" };
  }
}

export async function updateProduct(id: string, formData: FormData) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id && !session?.user?.email) {
      return { error: "Не авторизован" };
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: { user: true }
    });

    const isOwner = (session.user.id && product?.userId === session.user.id) || 
                    (session.user.email && product?.user?.email === session.user.email);

    if (!product || !isOwner) {
      return { error: "У вас нет прав на редактирование этого товара" };
    }

    const formCategories = formData.getAll("categories").filter(Boolean) as string[];
    const formCategory = (formData.get("category") as string) || product.category;

    const rawData = {
      title: formData.get("title"),
      price: formData.get("price"),
      description: formData.get("description") || "",
      category: formCategory,
      categories: formCategories.length > 0 ? formCategories : ((product as any).categories?.length ? (product as any).categories : [formCategory]),
      currency: (formData.get("currency") as string) || (product as any).currency || "RUB",
      images: formData.getAll("images").filter(Boolean),
    };

    if (rawData.images.length === 0) {
      rawData.images = product.images.length > 0 
        ? product.images 
        : ["https://via.placeholder.com/400?text=Нет+фото"];
    }

    const validatedFields = productSchema.safeParse(rawData);

    if (!validatedFields.success) {
      console.error("❌ ОШИБКА ВАЛИДАЦИИ ПРИ ОБНОВЛЕНИИ:", validatedFields.error.flatten().fieldErrors);
      return {
        errors: validatedFields.error.flatten().fieldErrors,
        message: "Заполните форму корректно",
      };
    }

    const { title, price, currency, description, category, images } = validatedFields.data;

    // 👇 ДОБАВЛЕНО: Обновление subCategory
    const subCategoryStr = formData.get("subCategory");
    const subCategory = typeof subCategoryStr === "string" && subCategoryStr.trim() !== "" 
      ? subCategoryStr 
      : null;

    const primaryCat = validatedFields.data.category || validatedFields.data.categories?.[0] || "Разное";
    const catsList = validatedFields.data.categories && validatedFields.data.categories.length > 0
      ? validatedFields.data.categories
      : [primaryCat];

    await prisma.product.update({
      where: { id },
      data: {
        title,
        price,
        currency: currency || "RUB",
        images,
        description: description || null,
        category: primaryCat,
        categories: catsList,
        subCategory, // <-- Обновляем в БД
      },
    });

    // Удаляем из Cloudinary фото, которые продавец убрал при редактировании
    if (product.images && product.images.length > 0) {
      const removedImages = product.images.filter((oldImg) => !images.includes(oldImg));
      if (removedImages.length > 0) {
        deleteProductImagesFromCloudinary(removedImages).catch((err) =>
          console.error("Ошибка удаления замененных фото из Cloudinary:", err)
        );
      }
    }

    revalidatePath("/dashboard", "layout");
    revalidatePath("/", "layout");
    revalidateTag("products");
    return { success: true };
  } catch (error) {
    console.error("Ошибка при обновлении товара:", error);
    return { error: "Внутренняя ошибка сервера при обновлении" };
  }
}

export async function bulkUpdateProductsStatus(ids: string[], status: "Активен" | "Скрыт") {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Не авторизован" };
    }

    if (!ids || ids.length === 0) {
      return { success: false, error: "Товары не выбраны" };
    }

    const result = await prisma.product.updateMany({
      where: {
        id: { in: ids },
        userId: session.user.id,
        deletedAt: null,
      },
      data: { status },
    });

    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/products", "layout");
    revalidatePath("/", "layout");
    revalidateTag("products");

    return { success: true, count: result.count };
  } catch (error) {
    console.error("Ошибка при массовом обновлении статуса:", error);
    return { success: false, error: "Не удалось обновить выбранные товары" };
  }
}

export async function bulkDeleteProducts(ids: string[]) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Не авторизован" };
    }

    if (!ids || ids.length === 0) {
      return { success: false, error: "Товары не выбраны" };
    }

    // Находим товары для удаления их фото из Cloudinary
    const productsToDelete = await prisma.product.findMany({
      where: {
        id: { in: ids },
        userId: session.user.id,
        deletedAt: null,
      },
      select: { id: true, images: true },
    });

    const allImages = productsToDelete.flatMap((p) => (p.images as string[]) || []);
    if (allImages.length > 0) {
      deleteProductImagesFromCloudinary(allImages).catch((err) =>
        console.error("Ошибка при массовом удалении фото из Cloudinary:", err)
      );
    }

    const result = await prisma.product.updateMany({
      where: {
        id: { in: ids },
        userId: session.user.id,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
        status: "Удален",
        images: [],
      },
    });

    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/products", "layout");
    revalidatePath("/", "layout");
    revalidateTag("products");

    return { success: true, count: result.count };
  } catch (error) {
    console.error("Ошибка при массовом удалении товаров:", error);
    return { success: false, error: "Не удалось удалить выбранные товары" };
  }
}

export async function duplicateProduct(id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Не авторизован" };
    }

    const original = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        price: true,
        oldPrice: true,
        currency: true,
        category: true,
        categories: true,
        subCategory: true,
        sizes: true,
        variants: true,
        images: true,
        userId: true,
        storeId: true,
      },
    });

    if (!original || original.userId !== session.user.id) {
      return { success: false, error: "Товар не найден или у вас нет прав на его копирование" };
    }

    const newProduct = await prisma.product.create({
      data: {
        title: `${original.title} (копия)`,
        description: original.description,
        price: original.price,
        oldPrice: original.oldPrice,
        currency: (original as any).currency || "RUB",
        category: original.category,
        categories: original.categories?.length ? original.categories : [original.category],
        subCategory: original.subCategory,
        sizes: original.sizes,
        variants: (original as any).variants ?? undefined,
        images: original.images,
        status: "Скрыт",
        userId: session.user.id,
        storeId: original.storeId,
      },
    });

    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/products", "layout");
    revalidatePath("/", "layout");
    revalidateTag("products");

    return { success: true, product: newProduct };
  } catch (error) {
    console.error("Ошибка при дублировании товара:", error);
    return { success: false, error: "Не удалось создать копию товара" };
  }
}

export type UpdateCredentialsInput = {
  email?: string;
  newPassword?: string;
  confirmPassword?: string;
  currentPassword?: string;
};

export async function updateUserCredentials(input: UpdateCredentialsInput) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id && !session?.user?.email) {
      return { success: false, error: "Не авторизован" };
    }

    if (session.user.impersonatedBy) {
      return {
        success: false,
        error: "Изменение почты и пароля недоступно в режиме входа администратора",
      };
    }

    const user = await prisma.user.findFirst({
      where: session.user.id
        ? { id: session.user.id }
        : session.user.email
        ? { email: session.user.email }
        : undefined,
    });

    if (!user) {
      return { success: false, error: "Пользователь не найден" };
    }

    const isUnclaimed = user.email.includes("@unclaimed.");

    // 1. Проверка текущего пароля (если аккаунт НЕ unclaimed и продавец меняет пароль)
    if (!isUnclaimed && input.newPassword) {
      if (!input.currentPassword) {
        return { success: false, error: "Введите текущий пароль для подтверждения смены" };
      }
      if (user.password) {
        const isMatch = await bcrypt.compare(input.currentPassword, user.password);
        if (!isMatch) {
          return { success: false, error: "Неверный текущий пароль" };
        }
      }
    }

    const updateData: { email?: string; password?: string } = {};

    // 2. Валидация и смена Email
    if (input.email && input.email.trim()) {
      const cleanEmail = input.email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        return { success: false, error: "Укажите корректный адрес электронной почты" };
      }

      if (cleanEmail !== user.email.toLowerCase()) {
        const existing = await prisma.user.findUnique({
          where: { email: cleanEmail },
        });
        if (existing && existing.id !== user.id) {
          return { success: false, error: "Этот email уже зарегистрирован другим пользователем" };
        }
        updateData.email = cleanEmail;
      }
    }

    // 3. Валидация и смена Пароля
    if (input.newPassword && input.newPassword.trim()) {
      const cleanPassword = input.newPassword.trim();
      if (cleanPassword.length < 6) {
        return { success: false, error: "Новый пароль должен содержать не менее 6 символов" };
      }
      if (input.confirmPassword && cleanPassword !== input.confirmPassword.trim()) {
        return { success: false, error: "Пароли не совпадают" };
      }
      const hashedPassword = await bcrypt.hash(cleanPassword, 10);
      updateData.password = hashedPassword;
    }

    if (Object.keys(updateData).length === 0) {
      return { success: false, error: "Вы не внесли изменений в почту или пароль" };
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard", "layout");
    revalidatePath("/admin");

    return {
      success: true,
      email: updatedUser.email,
      isNowClaimed: isUnclaimed && updateData.email ? !updateData.email.includes("@unclaimed.") : false,
      message: isUnclaimed
        ? "Поздравляем! Ваш аккаунт успешно активирован и привязан к вашей личной почте."
        : "Данные для входа успешно обновлены.",
    };
  } catch (err: any) {
    console.error("Ошибка при обновлении учетных данных:", err);
    return { success: false, error: err.message || "Ошибка сервера при обновлении данных" };
  }
}

export type BoostProductResult =
  | { success: true; bumpedAt: string; nextBoostAt: string }
  | { success: false; error: string; nextBoostAt?: string };

/**
 * Бесплатное поднятие 1 товара наверх каталога (доступно магазину 1 раз в 72 часа).
 */
export async function boostProductFree(productId: string): Promise<BoostProductResult> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id && !session?.user?.email) {
      return { success: false, error: "Не авторизован" };
    }

    const user = await prisma.user.findFirst({
      where: session.user.id
        ? { id: session.user.id }
        : { email: session.user.email as string },
      select: {
        id: true,
        store: {
          select: { id: true, lastFreeBoostAt: true },
        },
      },
    });

    if (!user) {
      return { success: false, error: "Пользователь не найден" };
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, userId: true, status: true, deletedAt: true },
    });

    if (!product || product.deletedAt || product.userId !== user.id) {
      return { success: false, error: "Товар не найден или у вас нет прав" };
    }

    if (product.status !== "Активен") {
      return { success: false, error: "Сначала опубликуйте товар, чтобы поднять его в топ" };
    }

    let lastBoostRef: Date | null = user.store?.lastFreeBoostAt ?? null;
    if (!user.store) {
      const latestBoosted = await prisma.product.findFirst({
        where: { userId: user.id, lastBoostedAt: { not: null } },
        orderBy: { lastBoostedAt: "desc" },
        select: { lastBoostedAt: true },
      });
      lastBoostRef = latestBoosted?.lastBoostedAt ?? null;
    }

    const now = new Date();
    const nextBoostAt = getNextFreeBoostAt(lastBoostRef);
    if (nextBoostAt && nextBoostAt.getTime() > now.getTime()) {
      return {
        success: false,
        error: `Бесплатное поднятие уже использовано. Следующее через ${formatBoostRemaining(nextBoostAt, now.getTime())}`,
        nextBoostAt: nextBoostAt.toISOString(),
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: product.id },
        data: {
          bumpedAt: now,
          lastBoostedAt: now,
        },
      });
      if (user.store?.id) {
        await tx.store.update({
          where: { id: user.store.id },
          data: { lastFreeBoostAt: now },
        });
      }
    });

    revalidateTag("products");
    revalidatePath("/", "layout");
    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/products", "layout");

    return {
      success: true,
      bumpedAt: now.toISOString(),
      nextBoostAt: new Date(now.getTime() + FREE_BOOST_COOLDOWN_MS).toISOString(),
    };
  } catch (error) {
    console.error("Ошибка при поднятии товара:", error);
    return { success: false, error: "Не удалось поднять товар. Попробуйте позже." };
  }
}

export type BulkDiscountResult =
  | { success: true; updatedCount: number; skippedCount: number }
  | { success: false; error: string };

/**
 * Массовое установление или снятие скидки для выбранных товаров продавца.
 * percent = 0 снимает скидку и возвращает исходную цену из oldPrice.
 * percent = 1..90 вычисляет новую цену от базовой (oldPrice, если уже была скидка, иначе price).
 */
export async function bulkApplyDiscount(
  ids: string[],
  percent: number
): Promise<BulkDiscountResult> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id && !session?.user?.email) {
      return { success: false, error: "Не авторизован" };
    }

    if (!Array.isArray(ids) || ids.length === 0) {
      return { success: false, error: "Не выбрано ни одного товара" };
    }

    const cleanPercent = Math.round(Number(percent));
    if (!Number.isFinite(cleanPercent) || cleanPercent < 0 || cleanPercent > 90) {
      return { success: false, error: "Укажите скидку от 1% до 90% (или 0 для снятия)" };
    }

    const user = await prisma.user.findFirst({
      where: session.user.id
        ? { id: session.user.id }
        : { email: session.user.email as string },
      select: { id: true },
    });

    if (!user) {
      return { success: false, error: "Пользователь не найден" };
    }

    const products = await prisma.product.findMany({
      where: {
        id: { in: ids },
        userId: user.id,
        deletedAt: null,
      },
      select: {
        id: true,
        price: true,
        oldPrice: true,
        variants: true,
      },
    });

    if (products.length === 0) {
      return { success: false, error: "Товары не найдены" };
    }

    let skippedCount = 0;
    const ops: ReturnType<typeof prisma.product.update>[] = [];

    for (const p of products) {
      const rawVariants = Array.isArray(p.variants)
        ? (p.variants as { name: string; price: number; oldPrice?: number | null }[])
        : null;
      const hasVariants = Boolean(rawVariants && rawVariants.length > 0);

      // Пропускаем товары с договорной ценой без вариантов
      if (p.price <= 0 && !hasVariants) {
        skippedCount += 1;
        continue;
      }

      if (cleanPercent === 0) {
        // Снятие скидки: восстанавливаем исходную цену из oldPrice
        let changed = false;
        let nextPrice = p.price;
        let nextOldPrice = p.oldPrice;

        if (p.oldPrice && p.oldPrice > p.price) {
          nextPrice = p.oldPrice;
          nextOldPrice = null;
          changed = true;
        }

        let nextVariants = rawVariants;
        if (hasVariants && rawVariants) {
          nextVariants = rawVariants.map((v) => {
            if (v.oldPrice && v.oldPrice > v.price) {
              changed = true;
              return { name: v.name, price: v.oldPrice };
            }
            return v;
          });
        }

        if (!changed) {
          skippedCount += 1;
          continue;
        }

        ops.push(
          prisma.product.update({
            where: { id: p.id },
            data: {
              price: nextPrice,
              oldPrice: nextOldPrice,
              ...(hasVariants ? { variants: nextVariants as any } : {}),
            },
          })
        );
      } else {
        // Установка скидки от базовой цены (чтобы повторная скидка не накладывалась на уже сниженную)
        const baseRoot =
          p.oldPrice && p.oldPrice > p.price && p.price > 0 ? p.oldPrice : p.price;
        const nextOldPrice = baseRoot > 0 ? baseRoot : p.oldPrice;
        const nextPrice =
          baseRoot > 0
            ? Math.max(1, Math.round(baseRoot * (1 - cleanPercent / 100)))
            : p.price;

        let nextVariants = rawVariants;
        if (hasVariants && rawVariants) {
          nextVariants = rawVariants.map((v) => {
            if (!v || typeof v.price !== "number" || v.price <= 0) return v;
            const baseVar =
              v.oldPrice && v.oldPrice > v.price ? v.oldPrice : v.price;
            return {
              name: v.name,
              price: Math.max(1, Math.round(baseVar * (1 - cleanPercent / 100))),
              oldPrice: baseVar,
            };
          });
        }

        ops.push(
          prisma.product.update({
            where: { id: p.id },
            data: {
              price: nextPrice,
              oldPrice: nextOldPrice,
              ...(hasVariants ? { variants: nextVariants as any } : {}),
            },
          })
        );
      }
    }

    if (ops.length > 0) {
      await prisma.$transaction(ops);
      revalidateTag("products");
      revalidatePath("/", "layout");
      revalidatePath("/dashboard", "layout");
      revalidatePath("/dashboard/products", "layout");
    }

    return {
      success: true,
      updatedCount: ops.length,
      skippedCount,
    };
  } catch (error) {
    console.error("Ошибка при массовом изменении скидки:", error);
    return { success: false, error: "Не удалось обновить скидки" };
  }
}
