"use server";

import { isValidDateString, kyivDayRange, todayKyiv } from "@/lib/date";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { MealType } from "@prisma/client";

/** Повертає id поточного користувача із сесії або null, якщо він не авторизований. */
async function getCurrentUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

export interface AddFoodParams {
  mealType: MealType;
  customName: string;
  weightGrams: number;
  calories: number;
  proteins: number;
  fats: number;
  carbs: number;
  productId?: string;
  recipeId?: string;
  date?: string;
}

export async function addFoodItem(data: AddFoodParams) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return { error: "Ви не авторизовані" };
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return { error: "Користувача не знайдено" };
    }

    // Календарна дата за Києвом (на Vercel сервер працює в UTC)
    const dateStr = isValidDateString(data.date) ? data.date : todayKyiv();
    const { start, end } = kyivDayRange(dateStr);

    let mealLog = await prisma.mealLog.findFirst({
      where: {
        userId: user.id,
        mealType: data.mealType,
        date: { gte: start, lt: end },
      },
    });

    if (!mealLog) {
      mealLog = await prisma.mealLog.create({
        data: {
          userId: user.id,
          mealType: data.mealType,
          date: start,
          totalCalories: 0,
        },
      });
    }

    await prisma.mealLogItem.create({
      data: {
        mealLogId: mealLog.id,
        productId: data.productId || null,
        recipeId: data.recipeId || null,
        customName: data.customName,
        weightGrams: data.weightGrams,
        calculatedCalories: data.calories,
        calculatedProteins: data.proteins,
        calculatedFats: data.fats,
        calculatedCarbs: data.carbs,
      },
    });

    await prisma.mealLog.update({
      where: { id: mealLog.id },
      data: {
        totalCalories: { increment: data.calories },
      },
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Помилка додавання їжі:", error);
    return { error: "Не вдалося зберегти продукт" };
  }
}
// 1. Видалення продукту зі щоденника
export async function deleteFoodItem(itemId: string) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { error: "Ви не авторизовані" };

    // Шукаємо елемент лише серед прийомів їжі поточного користувача
    const item = await prisma.mealLogItem.findFirst({
      where: { id: itemId, mealLog: { userId } },
    });

    if (!item) return { error: "Елемент не знайдено" };

    // 1. Видаляємо сам елемент
    await prisma.mealLogItem.delete({
      where: { id: itemId },
    });

    // 2. Перевіряємо, чи залишилися ще якісь продукти в цьому прийомі їжі
    const remainingItemsCount = await prisma.mealLogItem.count({
      where: { mealLogId: item.mealLogId },
    });

    if (remainingItemsCount === 0) {
      // Якщо це був останній продукт — видаляємо весь MealLog
      await prisma.mealLog.delete({
        where: { id: item.mealLogId },
      });
    } else {
      // Якщо там ще є продукти — просто оновлюємо суму калорій
      await prisma.mealLog.update({
        where: { id: item.mealLogId },
        data: {
          totalCalories: { decrement: item.calculatedCalories },
        },
      });
    }

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Помилка видалення елемента:", error);
    return { error: "Не вдалося видалити елемент" };
  }
}
// 2. Редагування порції елемента
export interface UpdateFoodParams {
  itemId: string;
  weightGrams: number;
  calories: number;
  proteins: number;
  fats: number;
  carbs: number;
}

export async function updateFoodItem(data: UpdateFoodParams) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { error: "Ви не авторизовані" };

    // Редагувати можна лише елементи власних прийомів їжі
    const oldItem = await prisma.mealLogItem.findFirst({
      where: { id: data.itemId, mealLog: { userId } },
    });

    if (!oldItem) return { error: "Елемент не знайдено" };

    // Обчислюємо різницю в калоріях для оновлення загальної суми
    const calorieDiff = data.calories - oldItem.calculatedCalories;

    await prisma.mealLogItem.update({
      where: { id: data.itemId },
      data: {
        weightGrams: data.weightGrams,
        calculatedCalories: data.calories,
        calculatedProteins: data.proteins,
        calculatedFats: data.fats,
        calculatedCarbs: data.carbs,
      },
    });

    // Коригуємо загальні калорії прийому їжі
    await prisma.mealLog.update({
      where: { id: oldItem.mealLogId },
      data: {
        totalCalories: { increment: calorieDiff },
      },
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Помилка оновлення елемента:", error);
    return { error: "Не вдалося оновити елемент" };
  }
}
