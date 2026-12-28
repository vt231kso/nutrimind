interface NutritionSummaryProps {
  weight: number;
  calculated: {
    calories: number;
    proteins: number;
    fats: number;
    carbs: number;
  };
}

export function NutritionSummary({ weight, calculated }: NutritionSummaryProps) {
  return (
    <div className="bg-purple-50 p-3 rounded-2xl border border-purple-100 flex justify-between items-center text-xs">
      <span className="font-semibold text-purple-900">Разом за {weight}г:</span>
      <div className="font-bold text-purple-700 space-x-1.5">
        <span>{calculated.calories} ккал</span>
        <span className="text-slate-300">|</span>
        <span className="text-blue-600">{calculated.proteins}Б</span>
        <span className="text-amber-600">{calculated.fats}Ж</span>
        <span className="text-emerald-600">{calculated.carbs}В</span>
      </div>
    </div>
  );
}
