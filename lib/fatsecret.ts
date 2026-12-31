export interface ExternalProduct {
  id?: string;
  name: string;
  caloriesPer100g: number;
  proteinsPer100g: number;
  fatsPer100g: number;
  carbsPer100g: number;
  barcode?: string;
  isExternal?: boolean;
}

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getAccessToken(): Promise<string | null> {
  const now = Date.now();
  if (cachedToken && now < tokenExpiresAt) {
    return cachedToken;
  }

  const clientId = process.env.Client_ID;
  const clientSecret = process.env.Client_Secret;

  if (!clientId || !clientSecret) {
    console.error("❌ Змінні Client_ID або Client_Secret відсутні в .env");
    return null;
  }

  try {
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const res = await fetch("https://oauth.fatsecret.com/connect/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials&scope=basic",
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });

    if (!res.ok) {
      console.error("❌ Помилка токена FatSecret:", res.status);
      return null;
    }

    const data = await res.json();
    cachedToken = data.access_token;
    tokenExpiresAt = now + (data.expires_in - 300) * 1000;
    return cachedToken;
  } catch (error) {
    console.error("❌ Помилка OAuth:", error);
    return null;
  }
}

function parseNutrient(desc: string, key: string): number {
  const regex = new RegExp(`${key}:\\s*([\\d.,]+)`, "i");
  const match = desc.match(regex);
  if (!match) return 0;
  const val = parseFloat(match[1].replace(",", "."));
  return isNaN(val) ? 0 : val;
}

/**
 * Визначає множник для перерахунку КБЖВ на 100 г за початком опису FatSecret.
 * "Per 100g - ..." → 1; "Per 250g - ..." → 0.4;
 * "Per 1 medium - ..." → null (вага порції невідома, перерахувати неможливо).
 * Для мілілітрів приймаємо густину ≈ 1 г/мл.
 */
function per100gFactor(desc: string): number | null {
  const match = desc.match(/^\s*(?:Per|На)\s+(\d+(?:[.,]\d+)?)\s*(g|ml|г|мл)(?=\s|-|$)/i);
  if (!match) return null;
  const amount = parseFloat(match[1].replace(",", "."));
  return amount > 0 ? 100 / amount : null;
}

export async function fetchFatSecretProducts(query: string): Promise<ExternalProduct[]> {
  if (!query || query.trim().length < 2) return [];

  const token = await getAccessToken();
  if (!token) return [];

  try {
    const searchUrl = `https://platform.fatsecret.com/rest/server.api?method=foods.search&search_expression=${encodeURIComponent(
      query.trim()
    )}&format=json&max_results=10`;

    const res = await fetch(searchUrl, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });

    if (!res.ok) return [];

    const data = await res.json();
    const foods = data?.foods?.food;
    if (!foods) return [];

    const foodList = Array.isArray(foods) ? foods : [foods];
    const results: ExternalProduct[] = [];

    for (const item of foodList) {
      const desc = item.food_description || "";
      // Опис може бути «на порцію» — перераховуємо на 100 г або пропускаємо продукт
      const factor = per100gFactor(desc);
      if (factor === null) continue;

      const cals =
        parseNutrient(desc, "Calories") ||
        parseNutrient(desc, "Калории") ||
        parseNutrient(desc, "Калорії");
      const fats =
        parseNutrient(desc, "Fat") ||
        parseNutrient(desc, "Жиры") ||
        parseNutrient(desc, "Жири");
      const carbs =
        parseNutrient(desc, "Carbs") ||
        parseNutrient(desc, "Углеводы") ||
        parseNutrient(desc, "Вуглеводи");
      const proteins =
        parseNutrient(desc, "Protein") ||
        parseNutrient(desc, "Белки") ||
        parseNutrient(desc, "Білки");

      const fullName = item.brand_name
        ? `${item.brand_name} ${item.food_name}`
        : item.food_name;

      if (fullName) {
        results.push({
          id: `fs-${item.food_id}`,
          name: fullName.trim(),
          caloriesPer100g: Math.round(cals * factor * 10) / 10,
          proteinsPer100g: Math.round(proteins * factor * 10) / 10,
          fatsPer100g: Math.round(fats * factor * 10) / 10,
          carbsPer100g: Math.round(carbs * factor * 10) / 10,
          isExternal: true,
        });
      }
    }

    return results;
  } catch (error) {
    console.error("❌ Помилка під час виклику FatSecret API:", error);
    return [];
  }
}
