"use client";

import { useState } from "react";
import { updateFoodItem } from "@/app/actions/food";
import { NutritionInputs } from "@/components/addfood/NutritionInputs";
import { NutritionSummary } from "@/components/addfood/NutritionSummary";
import { calculatePortionNutrition } from "@/lib/nutrition";

interface MealItemData {
  id: string;
  customName: string;
  weightGrams: number;
  calculatedCalories: number;
  calculatedProteins: number;
  calculatedFats: number;
  calculatedCarbs: number;
}

interface EditFoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: MealItemData;
}

export function EditFoodModal({ isOpen, onClose, item }: EditFoodModalProps) {
  // Вираховуємо базові показники на 100г з існуючого запису
  const factor = item.weightGrams / 100 || 1;
  const initialBase = {
    calories: String(Math.round(item.calculatedCalories / factor)),
    proteins: String(Number((item.calculatedProteins / factor).toFixed(1))),
    fats: String(Number((item.calculatedFats / factor).toFixed(1))),
    carbs: String(Number((item.calculatedCarbs / factor).toFixed(1))),
  };

  const [weight, setWeight] = useState(String(item.weightGrams));
  const [baseNutrition, setBaseNutrition] = useState(initialBase);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleNutritionChange = (field: string, value: string) => {
    setBaseNutrition((prev) => ({ ...prev, [field]: value }));
  };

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
    setLoading(true);
    setError(null);

    const res = await updateFoodItem({
      itemId: item.id,
      weightGrams: numWeight,
      per100g: parsedBase,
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
          <div>
            <h3 className="text-lg font-bold text-slate-800">Редагувати</h3>
            <p className="text-xs text-slate-500">{item.customName}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl font-bold">
            ✕
          </button>
        </div>

        {error && <div className="p-2 bg-red-50 text-red-600 text-xs rounded-xl text-center">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <NutritionInputs
            calories={baseNutrition.calories}
            proteins={baseNutrition.proteins}
            fats={baseNutrition.fats}
            carbs={baseNutrition.carbs}
            onChange={handleNutritionChange}
          />

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Вага порції (грами)
            </label>
            <input
              type="number"
              required
              min="1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-bold text-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <NutritionSummary weight={numWeight} calculated={calculated} />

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
              {loading ? "Збереження..." : "Зберегти зміни"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
