"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { MealType } from "@prisma/client";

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
function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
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

    const targetDate = data.date ? parseLocalDate(data.date) : new Date();

    // 3. Встановлюємо діапазон для обраного дня
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    let mealLog = await prisma.mealLog.findFirst({
      where: {
        userId: user.id,
        mealType: data.mealType,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    if (!mealLog) {
      mealLog = await prisma.mealLog.create({
        data: {
          userId: user.id,
          mealType: data.mealType,
          date: startOfDay,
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
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return { error: "Ви не авторизовані" };

    const item = await prisma.mealLogItem.findUnique({
      where: { id: itemId },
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
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return { error: "Ви не авторизовані" };

    const oldItem = await prisma.mealLogItem.findUnique({
      where: { id: data.itemId },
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
