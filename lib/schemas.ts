import { z } from "zod";

/** Максимальна калорійність одного прийому їжі (інваріант з моделі системи). */
export const MAX_MEAL_CALORIES = 5000;

const weightSchema = z
  .number()
  .positive("Вага порції має бути більшою за 0")
  .max(5000, "Вага порції не може перевищувати 5000 г");

/** Дані для додавання продукту в щоденник. КБЖВ рахує сервер. */
export const addFoodSchema = z.object({
  mealType: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]),
  productId: z.string().min(1, "Оберіть продукт"),
  weightGrams: weightSchema,
  date: z.string().optional(),
});

/** КБЖВ на 100 г із допустимими діапазонами. */
export const per100gSchema = z.object({
  calories: z.number().min(0, "Калорії не можуть бути від'ємними").max(1000, "Забагато калорій на 100 г"),
  proteins: z.number().min(0, "Білки не можуть бути від'ємними").max(100, "Білків не може бути більше 100 г"),
  fats: z.number().min(0, "Жири не можуть бути від'ємними").max(100, "Жирів не може бути більше 100 г"),
  carbs: z.number().min(0, "Вуглеводи не можуть бути від'ємними").max(100, "Вуглеводів не може бути більше 100 г"),
});

/** Дані для редагування позиції щоденника. */
export const updateFoodSchema = z.object({
  itemId: z.string().min(1),
  weightGrams: weightSchema,
  per100g: per100gSchema,
});

/** Перше повідомлення про помилку валідації — для показу користувачу. */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Некоректні дані";
}
