"use client";

import { useState } from "react";
import { AddFoodModal } from "@/components/addfood/AddFoodModal";
import { EditFoodModal } from "@/components/addfood/EditFoodModal";
import { deleteFoodItem } from "@/app/actions/food";
import { MealType } from "@prisma/client";

interface MealItem {
  id: string;
  customName: string;
  weightGrams: number;
  calculatedCalories: number;
  calculatedProteins: number;
  calculatedFats: number;
  calculatedCarbs: number;
}

interface MealLog {
  id: string;
  mealType: MealType;
  items: MealItem[];
}

const MEAL_CONFIG: Record<
  MealType,
  {
    label: string;
    icon: string;
    gradient: string;
    badgeBg: string;
  }
> = {
  [MealType.BREAKFAST]: {
    label: "Сніданок",
    icon: "🌅",
    gradient: "from-purple-500 to-indigo-500",
    badgeBg: "bg-purple-100/80 text-purple-800 border-purple-200/60",
  },
  [MealType.LUNCH]: {
    label: "Обід",
    icon: "☀️",
    gradient: "from-purple-600 to-fuchsia-600",
    badgeBg: "bg-fuchsia-100/80 text-fuchsia-800 border-fuchsia-200/60",
  },
  [MealType.DINNER]: {
    label: "Вечеря",
    icon: "🌙",
    gradient: "from-indigo-600 to-purple-700",
    badgeBg: "bg-indigo-100/80 text-indigo-800 border-indigo-200/60",
  },
  [MealType.SNACK]: {
    label: "Перекус",
    icon: "🍏",
    gradient: "from-violet-500 to-purple-500",
    badgeBg: "bg-violet-100/80 text-violet-800 border-violet-200/60",
  },
};

const MEALS_ORDER: MealType[] = [
  MealType.BREAKFAST,
  MealType.LUNCH,
  MealType.DINNER,
  MealType.SNACK,
];

export function MealList({ mealLogs }: { mealLogs: MealLog[] }) {
  const [activeMeal, setActiveMeal] = useState<{
    type: MealType;
    label: string;
  } | null>(null);
  const [editingItem, setEditingItem] = useState<MealItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await deleteFoodItem(id);
    setDeletingId(null);
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-xl font-black text-purple-950 tracking-tight">
            Прийоми їжі
          </h2>
          <p className="text-xs font-medium text-purple-400 mt-0.5">
            Деталізація вашого раціону за день
          </p>
        </div>
      </div>

      {MEALS_ORDER.map((type) => {
        const config = MEAL_CONFIG[type];
        const currentLog = mealLogs.find((m) => m.mealType === type);
        const items = currentLog?.items || [];
        const totalCals = items.reduce(
          (acc, i) => acc + (i.calculatedCalories || 0),
          0
        );

        return (
          <div
            key={type}
            className="group relative bg-white/90 backdrop-blur-xl rounded-3xl border border-purple-100/80 shadow-sm hover:shadow-xl hover:shadow-purple-500/10 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden"
          >
            {/* Верхня градієнтна фіолетова смужка */}
            <div className={`h-1.5 w-full bg-gradient-to-r ${config.gradient}`} />

            {/* Заголовок прийому їжі */}
            <div className="p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-purple-50/80 border border-purple-100 flex items-center justify-center text-xl shadow-inner shrink-0 group-hover:scale-110 transition-transform duration-300">
                  {config.icon}
                </div>
                <div>
                  <h3 className="font-bold text-purple-950 text-base leading-snug">
                    {config.label}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-semibold text-purple-400">
                      {items.length > 0
                        ? `${items.length} ${
                          items.length === 1
                            ? "продукт"
                            : items.length < 5
                              ? "продукти"
                              : "продуктів"
                        }`
                        : "Нічого не додано"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {items.length > 0 && (
                  <div
                    className={`px-3.5 py-1.5 rounded-2xl border text-xs font-black shadow-2xs ${config.badgeBg}`}
                  >
                    {Math.round(totalCals)} ккал
                  </div>
                )}

                <button
                  onClick={() =>
                    setActiveMeal({ type, label: config.label })
                  }
                  className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-2xl text-xs font-bold transition-all shadow-md shadow-purple-500/20 hover:shadow-lg hover:shadow-purple-500/30 active:scale-95 cursor-pointer"
                >
                  <span className="text-sm font-bold">+</span>
                  <span className="hidden sm:inline">Додати</span>
                </button>
              </div>
            </div>

            {/* Список продуктів */}
            {items.length > 0 && (
              <div className="px-5 pb-5 pt-1 space-y-2.5 border-t border-purple-100/50 bg-purple-50/30">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-purple-100/60 shadow-2xs hover:border-purple-300 hover:shadow-md transition-all group/item"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-bold text-slate-800 text-xs sm:text-sm truncate group-hover/item:text-purple-900 transition-colors">
                          {item.customName}
                        </span>
                        <span className="text-[11px] font-bold text-purple-400 shrink-0">
                          {item.weightGrams}г
                        </span>
                      </div>

                      {/* Мікро-плашки БЖВ */}
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-100 text-[10px] font-bold">
                          {item.calculatedProteins || 0}г Б
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-100 text-[10px] font-bold">
                          {item.calculatedFats || 0}г Ж
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-bold">
                          {item.calculatedCarbs || 0}г В
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-black text-purple-950 text-xs sm:text-sm bg-purple-50/80 px-3 py-1.5 rounded-xl border border-purple-100">
                        {Math.round(item.calculatedCalories)} ккал
                      </span>

                      {/* Кнопки дій */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setEditingItem(item)}
                          title="Редагувати"
                          className="p-2 text-purple-400 hover:text-purple-700 hover:bg-purple-100/80 rounded-xl transition-all active:scale-90 cursor-pointer"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          title="Видалити"
                          className="p-2 text-purple-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all active:scale-90 disabled:opacity-30 cursor-pointer"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {activeMeal && (
        <AddFoodModal
          isOpen={!!activeMeal}
          onClose={() => setActiveMeal(null)}
          mealType={activeMeal.type}
          mealTitle={activeMeal.label}
        />
      )}

      {editingItem && (
        <EditFoodModal
          isOpen={!!editingItem}
          onClose={() => setEditingItem(null)}
          item={editingItem}
        />
      )}
    </div>
  );
}
