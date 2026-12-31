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

export async function fetchOpenFoodProducts(query: string): Promise<ExternalProduct[]> {
  if (!query || query.trim().length < 2) return [];

  try {
    const searchUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      query.trim()
    )}&search_simple=1&action=process&json=1&page_size=8`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(searchUrl, {
      method: "GET",
      headers: {
        "User-Agent": "NutriMind - Android/iOS - Version 1.0 - www.nutrimind.app",
        Accept: "application/json",
        "Accept-Language": "uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!res.ok) return [];

    const data = await res.json();
    if (!data.products || !Array.isArray(data.products)) return [];

    const results: ExternalProduct[] = [];

    for (const p of data.products) {
      const name = p.product_name_uk || p.product_name || p.product_name_en;
      const nutriments = p.nutriments;

      if (name && nutriments) {
        const rawCals =
          nutriments["energy-kcal_100g"] ??
          nutriments["energy-kcal"] ??
          nutriments["energy-kcal_value"] ??
          0;
        const rawProteins =
          nutriments["proteins_100g"] ??
          nutriments["proteins"] ??
          nutriments["proteins_value"] ??
          0;
        const rawFats =
          nutriments["fat_100g"] ?? nutriments["fat"] ?? nutriments["fat_value"] ?? 0;
        const rawCarbs =
          nutriments["carbohydrates_100g"] ??
          nutriments["carbohydrates"] ??
          nutriments["carbohydrates_value"] ??
          0;

        const cals = parseFloat(String(rawCals)) || 0;
        const proteins = parseFloat(String(rawProteins)) || 0;
        const fats = parseFloat(String(rawFats)) || 0;
        const carbs = parseFloat(String(rawCarbs)) || 0;

        if (cals > 0 || proteins > 0 || fats > 0 || carbs > 0) {
          results.push({
            id: `off-${p.code || Math.random().toString(36).substr(2, 9)}`,
            name: String(name).trim(),
            caloriesPer100g: Math.round(cals * 10) / 10,
            proteinsPer100g: Math.round(proteins * 10) / 10,
            fatsPer100g: Math.round(fats * 10) / 10,
            carbsPer100g: Math.round(carbs * 10) / 10,
            barcode: p.code ? String(p.code) : undefined,
            isExternal: true,
          });
        }
      }
    }

    return results;
  } catch (error) {
    return [];
  }
}
export async function fetchProductByBarcode(barcode: string): Promise<ExternalProduct | null> {
  const cleanBarcode = barcode.trim();
  if (!cleanBarcode) return null;

  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(cleanBarcode)}.json`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "NutriMind - Web - Version 1.0",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(4000)
    });

    if (!res.ok) return null;

    const data = await res.json();
    if (data.status !== 1 || !data.product) return null;

    const p = data.product;
    const name = p.product_name_uk || p.product_name || p.product_name_en || "Продукт зі штрихкодом";
    const nutriments = p.nutriments || {};

    const rawCals = nutriments["energy-kcal_100g"] ?? nutriments["energy-kcal"] ?? nutriments["energy-kcal_value"] ?? 0;
    const rawProteins = nutriments["proteins_100g"] ?? nutriments["proteins"] ?? nutriments["proteins_value"] ?? 0;
    const rawFats = nutriments["fat_100g"] ?? nutriments["fat"] ?? nutriments["fat_value"] ?? 0;
    const rawCarbs = nutriments["carbohydrates_100g"] ?? nutriments["carbohydrates"] ?? nutriments["carbohydrates_value"] ?? 0;

    const cals = parseFloat(String(rawCals)) || 0;
    const proteins = parseFloat(String(rawProteins)) || 0;
    const fats = parseFloat(String(rawFats)) || 0;
    const carbs = parseFloat(String(rawCarbs)) || 0;

    return {
      id: `off-${p.code}`,
      name: String(name).trim(),
      caloriesPer100g: Math.round(cals * 10) / 10,
      proteinsPer100g: Math.round(proteins * 10) / 10,
      fatsPer100g: Math.round(fats * 10) / 10,
      carbsPer100g: Math.round(carbs * 10) / 10,
      barcode: String(p.code),
      isExternal: true,
    };
  } catch (error) {
    console.error("Помилка пошуку за штрихкодом:", error);
    return null;
  }
}
