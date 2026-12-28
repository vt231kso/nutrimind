import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Розширений еталонний список популярних продуктів харчування (КБЖВ на 100г)
const UKRAINIAN_PRODUCTS = [
  // --- Крупи, каші та хлібобулочні вироби ---
  { name: "Гречка відварна", caloriesPer100g: 110, proteinsPer100g: 4.2, fatsPer100g: 1.1, carbsPer100g: 21.3 },
  { name: "Вівсяна каша (на воді)", caloriesPer100g: 88, proteinsPer100g: 3.0, fatsPer100g: 1.7, carbsPer100g: 15.0 },
  { name: "Рис білий відварний", caloriesPer100g: 130, proteinsPer100g: 2.7, fatsPer100g: 0.3, carbsPer100g: 28.0 },
  { name: "Рис басматі відварний", caloriesPer100g: 120, proteinsPer100g: 3.0, fatsPer100g: 0.4, carbsPer100g: 25.2 },
  { name: "Макарони з твердих сортів (відварні)", caloriesPer100g: 131, proteinsPer100g: 5.0, fatsPer100g: 1.1, carbsPer100g: 25.0 },
  { name: "Булгур відварний", caloriesPer100g: 83, proteinsPer100g: 3.1, fatsPer100g: 0.2, carbsPer100g: 18.6 },
  { name: "Кускус відварний", caloriesPer100g: 112, proteinsPer100g: 3.8, fatsPer100g: 0.2, carbsPer100g: 23.2 },
  { name: "Хліб пшеничний", caloriesPer100g: 265, proteinsPer100g: 9.0, fatsPer100g: 3.2, carbsPer100g: 49.0 },
  { name: "Хліб житній (жито)", caloriesPer100g: 210, proteinsPer100g: 6.7, fatsPer100g: 1.1, carbsPer100g: 41.0 },
  { name: "Хлібці цільнозернові", caloriesPer100g: 310, proteinsPer100g: 10.0, fatsPer100g: 2.5, carbsPer100g: 60.0 },

  // --- М'ясо, птиця та яйця ---
  { name: "Куряче філе (відварне)", caloriesPer100g: 165, proteinsPer100g: 31.0, fatsPer100g: 3.6, carbsPer100g: 0.0 },
  { name: "Куряче філе (запечене)", caloriesPer100g: 153, proteinsPer100g: 30.0, fatsPer100g: 3.5, carbsPer100g: 0.0 },
  { name: "Куряче стегно (без шкіри, запечене)", caloriesPer100g: 185, proteinsPer100g: 24.0, fatsPer100g: 9.5, carbsPer100g: 0.0 },
  { name: "Індиче філе (відварне)", caloriesPer100g: 130, proteinsPer100g: 28.5, fatsPer100g: 1.7, carbsPer100g: 0.0 },
  { name: "Яловичина відварна", caloriesPer100g: 254, proteinsPer100g: 25.7, fatsPer100g: 16.5, carbsPer100g: 0.0 },
  { name: "Свинина пісна (запечена)", caloriesPer100g: 242, proteinsPer100g: 27.0, fatsPer100g: 14.0, carbsPer100g: 0.0 },
  { name: "Яйце куряче (відварне)", caloriesPer100g: 155, proteinsPer100g: 12.6, fatsPer100g: 10.6, carbsPer100g: 0.8 },
  { name: "Яйце куряче (смажене)", caloriesPer100g: 196, proteinsPer100g: 13.6, fatsPer100g: 15.0, carbsPer100g: 0.8 },

  // --- Риба та морепродукти ---
  { name: "Лосось запечений", caloriesPer100g: 206, proteinsPer100g: 22.0, fatsPer100g: 12.0, carbsPer100g: 0.0 },
  { name: "Минтай відварний", caloriesPer100g: 79, proteinsPer100g: 17.8, fatsPer100g: 0.7, carbsPer100g: 0.0 },
  { name: "Хек запечений", caloriesPer100g: 86, proteinsPer100g: 17.0, fatsPer100g: 2.2, carbsPer100g: 0.0 },
  { name: "Тунець у власному соку", caloriesPer100g: 116, proteinsPer100g: 25.5, fatsPer100g: 1.0, carbsPer100g: 0.0 },
  { name: "Креветки відварні", caloriesPer100g: 99, proteinsPer100g: 24.0, fatsPer100g: 0.3, carbsPer100g: 0.2 },

  // --- Молочні продукти та сири ---
  { name: "Сир кисломолочний 5%", caloriesPer100g: 121, proteinsPer100g: 17.0, fatsPer100g: 5.0, carbsPer100g: 1.8 },
  { name: "Сир кисломолочний 0.2%", caloriesPer100g: 71, proteinsPer100g: 18.0, fatsPer100g: 0.2, carbsPer100g: 3.3 },
  { name: "Сир кисломолочний 9%", caloriesPer100g: 159, proteinsPer100g: 16.0, fatsPer100g: 9.0, carbsPer100g: 2.0 },
  { name: "Молоко 2.5%", caloriesPer100g: 54, proteinsPer100g: 2.9, fatsPer100g: 2.5, carbsPer100g: 4.8 },
  { name: "Кефір 2.5%", caloriesPer100g: 53, proteinsPer100g: 2.9, fatsPer100g: 2.5, carbsPer100g: 4.0 },
  { name: "Йогурт грецький 2%", caloriesPer100g: 60, proteinsPer100g: 7.0, fatsPer100g: 2.0, carbsPer100g: 3.5 },
  { name: "Сметани 15%", caloriesPer100g: 160, proteinsPer100g: 2.6, fatsPer100g: 15.0, carbsPer100g: 3.6 },
  { name: "Твердий сир (Голландський / Радомер)", caloriesPer100g: 350, proteinsPer100g: 25.0, fatsPer100g: 26.0, carbsPer100g: 0.0 },
  { name: "Сир Моцарела", caloriesPer100g: 280, proteinsPer100g: 28.0, fatsPer100g: 17.0, carbsPer100g: 3.1 },
  { name: "Масло вершкове 82.5%", caloriesPer100g: 748, proteinsPer100g: 0.6, fatsPer100g: 82.5, carbsPer100g: 0.8 },

  // --- Овочі та зелень ---
  { name: "Огірок свіжий", caloriesPer100g: 15, proteinsPer100g: 0.8, fatsPer100g: 0.1, carbsPer100g: 3.0 },
  { name: "Помідор свіжий", caloriesPer100g: 18, proteinsPer100g: 0.9, fatsPer100g: 0.2, carbsPer100g: 3.9 },
  { name: "Картопля відварна", caloriesPer100g: 82, proteinsPer100g: 2.0, fatsPer100g: 0.1, carbsPer100g: 17.0 },
  { name: "Картопля запечена", caloriesPer100g: 93, proteinsPer100g: 2.5, fatsPer100g: 0.1, carbsPer100g: 21.0 },
  { name: "Морква свіжа", caloriesPer100g: 41, proteinsPer100g: 0.9, fatsPer100g: 0.2, carbsPer100g: 9.6 },
  { name: "Капуста білокачанна", caloriesPer100g: 25, proteinsPer100g: 1.3, fatsPer100g: 0.1, carbsPer100g: 5.8 },
  { name: "Броколі відварна", caloriesPer100g: 35, proteinsPer100g: 2.4, fatsPer100g: 0.4, carbsPer100g: 7.2 },
  { name: "Перець болгарський", caloriesPer100g: 27, proteinsPer100g: 1.0, fatsPer100g: 0.2, carbsPer100g: 5.3 },
  { name: "Авокадо", caloriesPer100g: 160, proteinsPer100g: 2.0, fatsPer100g: 14.7, carbsPer100g: 8.5 },

  // --- Фрукти та ягоди ---
  { name: "Яблуко", caloriesPer100g: 52, proteinsPer100g: 0.3, fatsPer100g: 0.2, carbsPer100g: 13.8 },
  { name: "Банан", caloriesPer100g: 89, proteinsPer100g: 1.1, fatsPer100g: 0.3, carbsPer100g: 22.8 },
  { name: "Апельсин", caloriesPer100g: 47, proteinsPer100g: 0.9, fatsPer100g: 0.1, carbsPer100g: 11.8 },
  { name: "Полуниця", caloriesPer100g: 32, proteinsPer100g: 0.7, fatsPer100g: 0.3, carbsPer100g: 7.7 },
  { name: "Лохина", caloriesPer100g: 57, proteinsPer100g: 0.7, fatsPer100g: 0.3, carbsPer100g: 14.5 },

  // --- Горіхи та олії ---
  { name: "Олія соняшникова", caloriesPer100g: 884, proteinsPer100g: 0.0, fatsPer100g: 100.0, carbsPer100g: 0.0 },
  { name: "Олія оливкова", caloriesPer100g: 884, proteinsPer100g: 0.0, fatsPer100g: 100.0, carbsPer100g: 0.0 },
  { name: "Мигдаль", caloriesPer100g: 579, proteinsPer100g: 21.0, fatsPer100g: 49.9, carbsPer100g: 21.6 },
  { name: "Волоський горіх", caloriesPer100g: 654, proteinsPer100g: 15.2, fatsPer100g: 65.2, carbsPer100g: 13.7 },
];

async function main() {
  console.log("Заповнення бази даних початковими базовими продуктами...");

  let addedCount = 0;
  let skippedCount = 0;

  for (const product of UKRAINIAN_PRODUCTS) {
    // Перевіряємо, чи продукт із такою назвою вже існує в БД
    const existing = await prisma.product.findFirst({
      where: {
        name: {
          equals: product.name,
          mode: "insensitive",
        },
      },
    });

    if (!existing) {
      await prisma.product.create({
        data: {
          name: product.name,
          caloriesPer100g: product.caloriesPer100g,
          proteinsPer100g: product.proteinsPer100g,
          fatsPer100g: product.fatsPer100g,
          carbsPer100g: product.carbsPer100g,
        },
      });
      addedCount++;
    } else {
      skippedCount++;
    }
  }

  console.log(`✅ Завершено! Додано нових продуктів: ${addedCount}. Пропущено (вже існували): ${skippedCount}.`);
}

main()
  .catch((e) => {
    console.error("❌ Помилка заповнення бази даних:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
