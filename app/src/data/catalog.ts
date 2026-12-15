import type { Food, FoodIndex, MarketItem } from '@/core/food';
import { createFoodIndex } from '@/core/food';
import foodsJson from './foods.json';
import marketJson from './market.json';

/** Banco de alimentos base (gerado por scripts/build_foods.py a partir da TACO e de rótulos). */
export const BASE_FOODS = foodsJson as unknown as Food[];
export const MARKET = marketJson as unknown as MarketItem[];
export const MARKET_BY_ID = new Map(MARKET.map((m) => [m.id, m]));

export const baseCatalog: FoodIndex = createFoodIndex(BASE_FOODS);

/** Catálogo base + alimentos do usuário (código de barras, criados à mão, estimados pela IA). */
export function catalogWith(custom: Food[]): FoodIndex {
  if (!custom.length) return baseCatalog;
  const ids = new Set(custom.map((f) => f.id));
  return createFoodIndex([...BASE_FOODS.filter((f) => !ids.has(f.id)), ...custom]);
}

export function defaultPrice(marketId: string): number | undefined {
  return MARKET_BY_ID.get(marketId)?.pricePerKg;
}
