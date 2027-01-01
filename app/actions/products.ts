"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { fetchOpenFoodProducts, fetchProductByBarcode } from "@/lib/openfood";
import { fetchFatSecretProducts } from "@/lib/fatsecret";

/** Повертає id поточного користувача із сесії або null. */
async function getCurrentUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

/**
 * Умова видимості продуктів:
 * загальний каталог бачать усі, власні продукти — лише автор.
 */
function visibleProducts(userId: string | null): Prisma.ProductWhereInput {
  return userId
    ? { OR: [{ isCustom: false }, { createdById: userId }] }
    : { isCustom: false };
}

export async function searchProducts(query: string) {
  const cleanQuery = query?.trim() || "";
  const userId = await getCurrentUserId();
  const visible = visibleProducts(userId);

  // Перевірка мінімальної та максимальної довжини
  if (cleanQuery.length < 2 || cleanQuery.length > 100) {
    return await prisma.product.findMany({ where: visible, take: 5 });
  }

  const localWhere: Prisma.ProductWhereInput = {
    AND: [visible, { name: { contains: cleanQuery, mode: "insensitive" } }],
  };

  try {
    // 1. Пошук у локальній БД (загальний каталог + власні продукти користувача)
    const localProducts = await prisma.product.findMany({
      where: localWhere,
      take: 10,
    });

    // 2. Паралельний пошук у зовнішніх API; збій одного не скасовує результати іншого
    const [offResult, fsResult] = await Promise.allSettled([
      fetchOpenFoodProducts(cleanQuery),
      fetchFatSecretProducts(cleanQuery),
    ]);
    const offProducts = offResult.status === "fulfilled" ? offResult.value : [];
    const fsProducts = fsResult.status === "fulfilled" ? fsResult.value : [];

    // 3. Об'єднання без дублікатів
    const existingNames = new Set(localProducts.map((p) => p.name.toLowerCase()));
    const combined = [...localProducts];

    for (const ext of [...offProducts, ...fsProducts]) {
      const lowerName = ext.name.toLowerCase();
      if (!existingNames.has(lowerName)) {
        combined.push(ext as any);
        existingNames.add(lowerName);
      }
    }

    return combined.slice(0, 15);
  } catch (error) {
    console.error("Помилка searchProducts:", error);
    return await prisma.product.findMany({ where: localWhere, take: 10 });
  }
}

export interface CreateProductParams {
  name: string;
  caloriesPer100g: number;
  proteinsPer100g: number;
  fatsPer100g: number;
  carbsPer100g: number;
  barcode?: string;
}

/**
 * Створює ВЛАСНИЙ продукт поточного користувача (isCustom = true).
 * До загального каталогу продукт може перевести лише адміністратор.
 */
export async function createProduct(data: CreateProductParams) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { error: "Ви не авторизовані" };
  }

  const cleanName = data.name?.trim() || "";
  const cleanBarcode = data.barcode?.trim() || null;

  // 1. Перевірка назви
  if (!cleanName || cleanName.length < 2) {
    return { error: "Назва продукту має містити щонайменше 2 символи" };
  }

  // 2. Перевірка чисельних типів та невід'ємності
  const cals = Number(data.caloriesPer100g);
  const prot = Number(data.proteinsPer100g);
  const fats = Number(data.fatsPer100g);
  const carbs = Number(data.carbsPer100g);

  if (isNaN(cals) || isNaN(prot) || isNaN(fats) || isNaN(carbs)) {
    return { error: "Показники КБЖВ мають бути коректними числами" };
  }

  if (cals < 0 || prot < 0 || fats < 0 || carbs < 0) {
    return { error: "Показники КБЖВ не можуть бути від'ємними" };
  }

  if (cals > 1000 || prot > 100 || fats > 100 || carbs > 100) {
    return { error: "Вказано занадто високі значення КБЖВ для 100г" };
  }

  try {
    // 3. Шукаємо дублікат лише серед продуктів, які бачить цей користувач
    const existing = await prisma.product.findFirst({
      where: {
        AND: [
          visibleProducts(userId),
          {
            OR: [
              { name: { equals: cleanName, mode: "insensitive" } },
              ...(cleanBarcode ? [{ barcode: cleanBarcode }] : []),
            ],
          },
        ],
      },
    });

    if (existing) {
      return { product: existing };
    }

    // 4. Створюємо власний продукт користувача
    const newProduct = await prisma.product.create({
      data: {
        name: cleanName,
        caloriesPer100g: Math.round(cals * 10) / 10,
        proteinsPer100g: Math.round(prot * 10) / 10,
        fatsPer100g: Math.round(fats * 10) / 10,
        carbsPer100g: Math.round(carbs * 10) / 10,
        barcode: cleanBarcode,
        isCustom: true,
        createdById: userId,
      },
    });

    return { product: newProduct };
  } catch (error) {
    console.error("Помилка створення продукту:", error);
    return { error: "Не вдалося зберегти продукт у каталог" };
  }
}

export async function searchByBarcode(barcode: string) {
  const cleanBarcode = barcode?.trim() || "";

  // Штрихкод має складатися з цифр (від 8 до 14 символів)
  if (!cleanBarcode || !/^\d{8,14}$/.test(cleanBarcode)) {
    return null;
  }

  try {
    const userId = await getCurrentUserId();

    // 1. Пошук у локальній БД серед видимих користувачу продуктів
    const localProduct = await prisma.product.findFirst({
      where: { AND: [visibleProducts(userId), { barcode: cleanBarcode }] },
    });

    if (localProduct) {
      return localProduct;
    }

    // 2. Пошук в OpenFoodFacts
    return await fetchProductByBarcode(cleanBarcode);
  } catch (error) {
    console.error("Помилка searchByBarcode:", error);
    return null;
  }
}
