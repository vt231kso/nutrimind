interface NutritionInputsProps {
  calories: string;
  proteins: string;
  fats: string;
  carbs: string;
  onChange: (field: string, value: string) => void;
}

export function NutritionInputs({
                                  calories,
                                  proteins,
                                  fats,
                                  carbs,
                                  onChange,
                                }: NutritionInputsProps) {
  return (
    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-2">
      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
        Показники на 100 грамів
      </span>
      <div className="grid grid-cols-4 gap-2">
        <div>
          <label className="text-[10px] text-slate-500 block">Ккал *</label>
          <input
            type="number"
            required
            min="0"
            step="0.1"
            placeholder="0"
            value={calories}
            onChange={(e) => onChange("calories", e.target.value)}
            className="w-full p-1.5 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>
        <div>
          <label className="text-[10px] text-blue-500 block font-semibold">
            Білки *
          </label>
          <input
            type="number"
            required
            min="0"
            step="0.1"
            placeholder="0"
            value={proteins}
            onChange={(e) => onChange("proteins", e.target.value)}
            className="w-full p-1.5 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>
        <div>
          <label className="text-[10px] text-amber-500 block font-semibold">
            Жири *
          </label>
          <input
            type="number"
            required
            min="0"
            step="0.1"
            placeholder="0"
            value={fats}
            onChange={(e) => onChange("fats", e.target.value)}
            className="w-full p-1.5 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>
        <div>
          <label className="text-[10px] text-emerald-500 block font-semibold">
            Вуглеводи *
          </label>
          <input
            type="number"
            required
            min="0"
            step="0.1"
            placeholder="0"
            value={carbs}
            onChange={(e) => onChange("carbs", e.target.value)}
            className="w-full p-1.5 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>
      </div>
    </div>
  );
}
