"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { MealType } from "@prisma/client";
import { isValidDateString, kyivDayRange, todayKyiv } from "@/lib/date";
import { calculatePortionNutrition } from "@/lib/nutrition";
import { visibleProducts } from "@/lib/visibility";
import { addFoodSchema, updateFoodSchema, firstError, MAX_MEAL_CALORIES } from "@/lib/schemas";

/** Повертає id поточного користувача із сесії або null, якщо він не авторизований. */
async function getCurrentUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

export interface AddFoodParams {
  mealType: MealType;
  productId: string;
  weightGrams: number;
  date?: string;
}

/** Додає продукт у щоденник. КБЖВ порції розраховує сервер за даними продукту з БД. */
export async function addFoodItem(data: AddFoodParams) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { error: "Ви не авторизовані" };

    // 1. Валідація вхідних даних
    const parsed = addFoodSchema.safeParse(data);
    if (!parsed.success) return { error: firstError(parsed.error) };
    const { mealType, productId, weightGrams, date } = parsed.data;

    // 2. Продукт беремо з БД (лише доступний цьому користувачу)
    const product = await prisma.product.findFirst({
      where: { AND: [visibleProducts(userId), { id: productId }] },
    });
    if (!product) return { error: "Продукт не знайдено" };

    // 3. Розрахунок КБЖВ порції на сервері
    const portion = calculatePortionNutrition(
      {
        calories: product.caloriesPer100g,
        proteins: product.proteinsPer100g,
        fats: product.fatsPer100g,
        carbs: product.carbsPer100g,
      },
      weightGrams
    );

    // 4. Календарна дата за Києвом (на Vercel сервер працює в UTC)
    const dateStr = isValidDateString(date) ? date : todayKyiv();
    const { start, end } = kyivDayRange(dateStr);

    let mealLog = await prisma.mealLog.findFirst({
      where: { userId, mealType, date: { gte: start, lt: end } },
    });

    // 5. Ліміт калорійності одного прийому їжі
    const currentTotal = mealLog?.totalCalories ?? 0;
    if (currentTotal + portion.calories > MAX_MEAL_CALORIES) {
      return { error: `Перевищено ліміт ${MAX_MEAL_CALORIES} ккал для одного прийому їжі` };
    }

    if (!mealLog) {
      mealLog = await prisma.mealLog.create({
        data: { userId, mealType, date: start, totalCalories: 0 },
      });
    }

    await prisma.mealLogItem.create({
      data: {
        mealLogId: mealLog.id,
        productId: product.id,
        customName: product.name,
        weightGrams,
        calculatedCalories: portion.calories,
        calculatedProteins: portion.proteins,
        calculatedFats: portion.fats,
        calculatedCarbs: portion.carbs,
      },
    });

    await prisma.mealLog.update({
      where: { id: mealLog.id },
      data: { totalCalories: { increment: portion.calories } },
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Помилка додавання їжі:", error);
    return { error: "Не вдалося зберегти продукт" };
  }
}

/** Видаляє позицію зі щоденника (лише власну). */
export async function deleteFoodItem(itemId: string) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { error: "Ви не авторизовані" };

    // Шукаємо елемент лише серед прийомів їжі поточного користувача
    const item = await prisma.mealLogItem.findFirst({
      where: { id: itemId, mealLog: { userId } },
    });

    if (!item) return { error: "Елемент не знайдено" };

    await prisma.mealLogItem.delete({ where: { id: itemId } });

    const remainingItemsCount = await prisma.mealLogItem.count({
      where: { mealLogId: item.mealLogId },
    });

    if (remainingItemsCount === 0) {
      // Якщо це був останній продукт — видаляємо весь прийом їжі
      await prisma.mealLog.delete({ where: { id: item.mealLogId } });
    } else {
      await prisma.mealLog.update({
        where: { id: item.mealLogId },
        data: { totalCalories: { decrement: item.calculatedCalories } },
      });
    }

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Помилка видалення елемента:", error);
    return { error: "Не вдалося видалити елемент" };
  }
}

export interface UpdateFoodParams {
  itemId: string;
  weightGrams: number;
  per100g: { calories: number; proteins: number; fats: number; carbs: number };
}

/** Редагує вагу та КБЖВ позиції (лише власної). Розрахунок порції — на сервері. */
export async function updateFoodItem(data: UpdateFoodParams) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { error: "Ви не авторизовані" };

    const parsed = updateFoodSchema.safeParse(data);
    if (!parsed.success) return { error: firstError(parsed.error) };
    const { itemId, weightGrams, per100g } = parsed.data;

    // Редагувати можна лише елементи власних прийомів їжі
    const oldItem = await prisma.mealLogItem.findFirst({
      where: { id: itemId, mealLog: { userId } },
      include: { mealLog: true },
    });

    if (!oldItem) return { error: "Елемент не знайдено" };

    const portion = calculatePortionNutrition(per100g, weightGrams);

    // Нова сума прийому їжі: прибираємо стару позицію, додаємо нову
    const newTotal = oldItem.mealLog.totalCalories - oldItem.calculatedCalories + portion.calories;
    if (newTotal > MAX_MEAL_CALORIES) {
      return { error: `Перевищено ліміт ${MAX_MEAL_CALORIES} ккал для одного прийому їжі` };
    }

    await prisma.mealLogItem.update({
      where: { id: itemId },
      data: {
        weightGrams,
        calculatedCalories: portion.calories,
        calculatedProteins: portion.proteins,
        calculatedFats: portion.fats,
        calculatedCarbs: portion.carbs,
      },
    });

    await prisma.mealLog.update({
      where: { id: oldItem.mealLogId },
      data: { totalCalories: newTotal },
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Помилка оновлення елемента:", error);
    return { error: "Не вдалося оновити елемент" };
  }
}
