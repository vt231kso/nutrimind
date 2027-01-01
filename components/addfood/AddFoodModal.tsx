"use client";

import { useState } from "react";
import { addFoodItem } from "@/app/actions/food";
import { createProduct } from "@/app/actions/products";
import { ProductSearchInput, SearchProduct } from "@/components/addfood/ProductSearchInput";
import { NutritionInputs } from "@/components/addfood/NutritionInputs";
import { NutritionSummary } from "@/components/addfood/NutritionSummary";
import { calculatePortionNutrition } from "@/lib/nutrition";
import { validateMealInput } from "@/lib/validation";
import { MealType } from "@prisma/client";
import { useSearchParams } from "next/navigation";

interface AddFoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealType: MealType;
  mealTitle: string;
}

export function AddFoodModal({
                               isOpen,
                               onClose,
                               mealType,
                               mealTitle,
                             }: AddFoodModalProps) {
  const searchParams = useSearchParams();
  const selectedDate = searchParams.get("date") || undefined;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<SearchProduct | null>(null);

  const [weight, setWeight] = useState("100");
  const [baseNutrition, setBaseNutrition] = useState({
    calories: "",
    proteins: "",
    fats: "",
    carbs: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Вибір продукту зі списку підказок (автозаповнення КБЖВ)
  const handleSelectProduct = (product: SearchProduct) => {
    setSelectedProduct(product);
    setSearchQuery(product.name);
    setBaseNutrition({
      calories: String(product.caloriesPer100g),
      proteins: String(product.proteinsPer100g),
      fats: String(product.fatsPer100g),
      carbs: String(product.carbsPer100g),
    });
  };

  const handleNutritionChange = (field: string, value: string) => {
    setBaseNutrition((prev) => ({ ...prev, [field]: value }));
  };

  // Розрахунок підсумкового КБЖВ відповідно до вказаної ваги
  const numWeight = parseFloat(weight) || 0;
  const parsedBase = {
    calories: parseFloat(baseNutrition.calories) || 0,
    proteins: parseFloat(baseNutrition.proteins) || 0,
    fats: parseFloat(baseNutrition.fats) || 0,
    carbs: parseFloat(baseNutrition.carbs) || 0,
  };
  const calculated = calculatePortionNutrition(parsedBase, numWeight);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 1. Клієнтська перевірка валідності даних
    const validationError = validateMealInput(searchQuery, baseNutrition, numWeight);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    let productId = selectedProduct?.id;

    // 2. Якщо продукт із зовнішнього API (інтернет) — зберігаємо його в локальну БД
    if (selectedProduct && selectedProduct.isExternal) {
      const created = await createProduct({
        name: selectedProduct.name,
        caloriesPer100g: selectedProduct.caloriesPer100g,
        proteinsPer100g: selectedProduct.proteinsPer100g,
        fatsPer100g: selectedProduct.fatsPer100g,
        carbsPer100g: selectedProduct.carbsPer100g,
        barcode: selectedProduct.barcode || undefined,
      });

      if (created.error || !created.product) {
        setError(created.error || "Не вдалося зберегти продукт у каталог");
        setLoading(false);
        return;
      }

      productId = created.product.id;
    }
    // 3. Якщо продукт не обрано зі списку, але назва та КБЖВ введені вручну
    else if (!productId && searchQuery.trim()) {
      const created = await createProduct({
        name: searchQuery,
        caloriesPer100g: parsedBase.calories,
        proteinsPer100g: parsedBase.proteins,
        fatsPer100g: parsedBase.fats,
        carbsPer100g: parsedBase.carbs,
      });

      if (created.error || !created.product) {
        setError(created.error || "Не вдалося зберегти новий продукт");
        setLoading(false);
        return;
      }
      productId = created.product.id;
    }

    // 4. Додаємо запис у щоденник (КБЖВ порції рахує сервер)
    if (!productId) {
      setError("Оберіть продукт або введіть його дані");
      setLoading(false);
      return;
    }

    const res = await addFoodItem({
      mealType,
      productId,
      weightGrams: numWeight,
      date: selectedDate,
    });

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-4 relative">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-800">
            Додати в «{mealTitle}»
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1 transition-colors"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-2.5 bg-red-50 border border-red-100 text-red-600 text-xs rounded-xl text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Пошуковий інпут зі сканером штрихкодів та підказками */}
          <ProductSearchInput
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setSelectedProduct(null);
            }}
            onSelectProduct={handleSelectProduct}
          />

          {/* Інпути КБЖВ на 100г */}
          <NutritionInputs
            calories={baseNutrition.calories}
            proteins={baseNutrition.proteins}
            fats={baseNutrition.fats}
            carbs={baseNutrition.carbs}
            onChange={handleNutritionChange}
          />

          {/* Інпут ваги порції */}
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Вага порції (грами)
            </label>
            <input
              type="number"
              required
              min="1"
              placeholder="100"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold text-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Підсумкова картка КБЖВ порції */}
          <NutritionSummary weight={numWeight} calculated={calculated} />

          {/* Кнопки дії */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-200 transition"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-purple-600 text-white rounded-xl text-xs font-semibold hover:bg-purple-700 transition disabled:opacity-50"
            >
              {loading ? "Збереження..." : "Зберегти в щоденник"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
