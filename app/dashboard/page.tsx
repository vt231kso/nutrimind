import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { MealList } from "@/components/addfood/MealList";
import { DateSelector } from "@/components/addfood/DateSelector";

interface DashboardProps {
  searchParams: Promise<{ date?: string }>;
}

function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default async function DashboardPage({ searchParams }: DashboardProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: {
      id: true,
      name: true,
      targetCalories: true,
      targetProteins: true,
      targetFats: true,
      targetCarbs: true,
    },
  });

  if (!user?.targetCalories) {
    redirect("/onboarding");
  }

  const resolvedParams = await searchParams;
  const dateQuery = resolvedParams.date;
  const targetDate = dateQuery ? parseLocalDate(dateQuery) : new Date();

  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  const dateStringForSelector = formatLocalDate(startOfDay);

  const mealLogs = await prisma.mealLog.findMany({
    where: {
      userId: user.id,
      date: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
    include: {
      items: true,
    },
  });

  let consumedCalories = 0;
  let consumedProteins = 0;
  let consumedFats = 0;
  let consumedCarbs = 0;

  mealLogs.forEach((log) => {
    log.items.forEach((item) => {
      consumedCalories += item.calculatedCalories || 0;
      consumedProteins += item.calculatedProteins || 0;
      consumedFats += item.calculatedFats || 0;
      consumedCarbs += item.calculatedCarbs || 0;
    });
  });

  return (
    <main className="min-h-screen bg-slate-50/50 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-8">

        {/* Шапка з Привітанням та Календарем */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/60 p-6 rounded-3xl border border-slate-100 shadow-xs">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">
              Вітаємо, {user.name || "користувач"}! 👋
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500">
              Ваш щоденний щоденник харчування та баланс
            </p>
          </div>

          <div className="self-center md:self-auto shrink-0">
            <DateSelector selectedDate={dateStringForSelector} />
          </div>
        </div>

        {/* Блок КБЖВ */}
        <div className="bg-white p-6 rounded-3xl shadow-xl shadow-purple-100/40 border border-purple-100/80 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 bg-purple-50/80 rounded-2xl text-center border border-purple-100/50">
            <span className="text-xs font-bold text-purple-600 block mb-1">
              Калорії
            </span>
            <span className="text-2xl font-black text-purple-950">
              {Math.round(consumedCalories)} / {user.targetCalories}
            </span>
            <span className="text-[10px] font-semibold text-purple-400 block mt-1">
              ккал
            </span>
          </div>

          <div className="p-4 bg-blue-50/80 rounded-2xl text-center border border-blue-100/50">
            <span className="text-xs font-bold text-blue-600 block mb-1">
              Білки
            </span>
            <span className="text-xl font-black text-blue-950">
              {Math.round(consumedProteins)} / {user.targetProteins}г
            </span>
          </div>

          <div className="p-4 bg-amber-50/80 rounded-2xl text-center border border-amber-100/50">
            <span className="text-xs font-bold text-amber-600 block mb-1">
              Жири
            </span>
            <span className="text-xl font-black text-amber-950">
              {Math.round(consumedFats)} / {user.targetFats}г
            </span>
          </div>

          <div className="p-4 bg-emerald-50/80 rounded-2xl text-center border border-emerald-100/50">
            <span className="text-xs font-bold text-emerald-600 block mb-1">
              Вуглеводи
            </span>
            <span className="text-xl font-black text-emerald-950">
              {Math.round(consumedCarbs)} / {user.targetCarbs}г
            </span>
          </div>
        </div>

        {/* Розділи прийомів їжі */}
        <MealList mealLogs={mealLogs} />
      </div>
    </main>
  );
}
