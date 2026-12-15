import { macrosFor, type Food } from '@/core/food';
import { normalize } from '@/core/search';
import { parseMealText, type MealItem } from '@/core/textMeal';
import type { MacrosWithFiber } from '@/core/types';
import { getCatalog, getSearch } from '@/features/engine';

export type { MealItem };

export interface MealAnalysis {
  items: MealItem[];
  question: string;
  notes: string;
  usage?: { used: number; limit: number };
  /** true quando veio do leitor local (sem IA). */
  local?: boolean;
}

/** Converte o item num alimento: o do catálogo quando houver id; senão, um alimento estimado pela IA. */
export function foodForItem(item: MealItem): Food {
  const known = item.food_id ? getCatalog().get(item.food_id) : undefined;
  if (known) return known;
  return {
    id: `ia-${normalize(item.name).replace(/\s+/g, '-').slice(0, 40) || 'item'}`,
    name: item.name,
    kind: 'ia',
    zone: 'extra',
    roles: [],
    meals: ['cafe', 'lanche', 'almoco', 'jantar', 'ceia'],
    per100: { kcal: item.kcal_100g, p: item.protein_100g, c: item.carbs_100g, f: item.fat_100g, fib: item.fiber_100g },
    measures: [],
    portion: [10, item.grams, item.grams * 3],
    step: 5,
    tags: [],
    pop: 0,
    auto: false,
    source: 'ia',
    look: { shape: 'mixed', color: '#D9B27C', accent: '#A9824F' },
  };
}

export function itemMacros(item: MealItem): MacrosWithFiber {
  return macrosFor(foodForItem(item), item.grams);
}

/** Leitor local (sem IA), usando o catálogo atual. */
export function parseMealLocally(text: string): MealAnalysis {
  const r = parseMealText(text, getSearch().search);
  return { items: r.items, question: '', notes: r.missing.length ? `Não reconheci: ${r.missing.join(', ')}. Adicione pela busca.` : '', local: true };
}
