export interface NutritionValues {
  calories: string;
  proteins: string;
  fats: string;
  carbs: string;
}

export function validateMealInput(
  query: string,
  nutrition: NutritionValues,
  weight: number
): string | null {
  if (!query.trim()) {
    return "Будь ласка, введіть назву продукту або штрихкод";
  }

  if (
    nutrition.calories.trim() === "" ||
    nutrition.proteins.trim() === "" ||
    nutrition.fats.trim() === "" ||
    nutrition.carbs.trim() === ""
  ) {
    return "Заповніть всі показники КБЖВ на 100 грамів";
  }

  const cals = parseFloat(nutrition.calories);
  const prot = parseFloat(nutrition.proteins);
  const fats = parseFloat(nutrition.fats);
  const carbs = parseFloat(nutrition.carbs);

  if (isNaN(cals) || isNaN(prot) || isNaN(fats) || isNaN(carbs)) {
    return "Показники КБЖВ мають бути коректними числами";
  }

  if (cals < 0 || prot < 0 || fats < 0 || carbs < 0) {
    return "Показники КБЖВ не можуть бути від'ємними";
  }

  if (weight <= 0 || isNaN(weight)) {
    return "Вкажіть коректну вагу порції в грамах";
  }

  return null; // Помилок немає
}
