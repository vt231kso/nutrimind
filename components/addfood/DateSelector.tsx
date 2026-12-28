"use client";

import { useRouter } from "next/navigation";

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function DateSelector({ selectedDate }: { selectedDate: string }) {
  const router = useRouter();

  const todayStr = formatLocalDate(new Date());
  const baseDate = selectedDate ? parseLocalDate(selectedDate) : new Date();

  // Назва місяця та рік для шапки календаря
  const monthYearLabel = new Intl.DateTimeFormat("uk-UA", {
    month: "long",
    year: "numeric",
  }).format(baseDate);

  // Генеруємо 5 днів
  const days = Array.from({ length: 5 }).map((_, index) => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + (index - 2));

    const isoDate = formatLocalDate(d);
    const dayNumber = d.getDate();

    const dayName = new Intl.DateTimeFormat("uk-UA", { weekday: "short" })
      .format(d)
      .toUpperCase();

    return {
      isoDate,
      dayNumber,
      dayName,
      isToday: isoDate === todayStr,
      isSelected: isoDate === selectedDate,
    };
  });

  const handleSelect = (isoDate: string) => {
    router.push(`/dashboard?date=${isoDate}`);
  };

  const handleShiftDays = (offset: number) => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + offset);
    router.push(`/dashboard?date=${formatLocalDate(d)}`);
  };

  return (
    <div className="bg-white/90 backdrop-blur-md p-3 rounded-3xl border border-slate-100 shadow-sm space-y-2.5">
      {/* Навігація по місяцю */}
      <div className="flex items-center justify-between px-1 text-xs">
        <button
          onClick={() => handleShiftDays(-1)}
          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
          title="Попередній день"
        >
          ‹
        </button>

        <span className="font-bold text-slate-700 capitalize tracking-wide text-[11px]">
          {monthYearLabel}
        </span>

        <button
          onClick={() => handleShiftDays(1)}
          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
          title="Наступний день"
        >
          ›
        </button>
      </div>

      {/* Ряд із 5 квадратів */}
      <div className="flex items-center gap-2">
        {days.map((day) => (
          <button
            key={day.isoDate}
            onClick={() => handleSelect(day.isoDate)}
            className={`w-12 h-16 flex flex-col items-center justify-center rounded-2xl transition-all duration-200 select-none relative ${
              day.isSelected
                ? "bg-gradient-to-b from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/25 scale-105"
                : "bg-slate-50/80 hover:bg-slate-100/80 text-slate-600 border border-slate-100/50"
            }`}
          >
            <span
              className={`text-[9px] font-bold tracking-wider ${
                day.isSelected ? "text-purple-200" : "text-slate-400"
              }`}
            >
              {day.dayName}
            </span>

            <span
              className={`text-base font-black mt-0.5 ${
                day.isSelected ? "text-white" : "text-slate-800"
              }`}
            >
              {day.dayNumber}
            </span>

            {/* Індикатор для сьогоднішнього дня */}
            {day.isToday && (
              <span
                className={`w-1.5 h-1.5 rounded-full absolute bottom-1.5 ${
                  day.isSelected ? "bg-white" : "bg-purple-600"
                }`}
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
