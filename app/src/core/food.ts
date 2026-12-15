import type { DietStyle, MacrosWithFiber, MealSlot, Restriction } from './types';

/** Área do prato (ou do recipiente) onde o alimento aparece no montador. */
export type Zone =
  | 'base'
  | 'leguminosa'
  | 'proteina'
  | 'salada'
  | 'legume'
  | 'extra'
  | 'fruta'
  | 'copo'
  | 'tigela'
  | 'pao';

/** Papel do alimento na composição de uma refeição (usado pelo gerador de cardápio). */
export type Role =
  | 'carb_base'
  | 'bread'
  | 'legume'
  | 'protein_main'
  | 'protein_light'
  | 'veg_raw'
  | 'veg_cooked'
  | 'fruit'
  | 'fat_add'
  | 'fat_food'
  | 'cereal'
  | 'dairy_drink'
  | 'drink'
  | 'sweet'
  | 'mixed';

export type MealKind = 'cafe' | 'lanche' | 'almoco' | 'jantar' | 'ceia';

export interface Per100 {
  kcal: number;
  p: number;
  c: number;
  f: number;
  fib: number;
}

export interface Measure {
  label: string;
  g: number;
}

export interface FoodLook {
  shape: string;
  color: string;
  accent: string;
}

export interface Food {
  id: string;
  name: string;
  kind: string;
  zone: Zone;
  roles: Role[];
  meals: MealKind[];
  per100: Per100;
  measures: Measure[];
  /** [mínima, típica, máxima] em gramas. */
  portion: [number, number, number];
  /** Passo de arredondamento em gramas (para itens em unidade, o tamanho da unidade ou meia unidade). */
  step: number;
  unit?: Measure;
  tags: string[];
  /** Popularidade de 0 a 1 (alimentos básicos têm prioridade nas sugestões). */
  pop: number;
  /** Pode entrar no cardápio automático. */
  auto: boolean;
  source: 'taco' | 'rotulo' | 'usda' | 'calc' | 'off' | 'user' | 'ia';
  look: FoodLook;
  tacoId?: number;
  ref?: string;
  aliases?: string[];
  market?: { id: string; factor: number };
  brand?: string;
  barcode?: string;
  /** Alimento criado pelo usuário ou vindo do código de barras. */
  custom?: boolean;
}

export interface MarketItem {
  id: string;
  name: string;
  cat: 'hortifruti' | 'acougue' | 'peixaria' | 'mercearia' | 'laticinios' | 'padaria' | 'frios' | 'bebidas';
  pricePerKg: number;
  unit?: Measure;
  shelfDays?: number;
}

export interface FoodIndex {
  get(id: string): Food | undefined;
  all(): Food[];
}

export function createFoodIndex(foods: Food[]): FoodIndex {
  const map = new Map(foods.map((f) => [f.id, f]));
  return {
    get: (id) => map.get(id),
    all: () => foods,
  };
}

export function macrosFor(food: Pick<Food, 'per100'>, grams: number): MacrosWithFiber {
  const k = grams / 100;
  return {
    kcal: food.per100.kcal * k,
    protein: food.per100.p * k,
    carbs: food.per100.c * k,
    fat: food.per100.f * k,
    fiber: food.per100.fib * k,
  };
}

export function sumMacros(list: MacrosWithFiber[]): MacrosWithFiber {
  return list.reduce(
    (s, m) => ({
      kcal: s.kcal + m.kcal,
      protein: s.protein + m.protein,
      carbs: s.carbs + m.carbs,
      fat: s.fat + m.fat,
      fiber: s.fiber + (m.fiber ?? 0),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  );
}

export function slotKind(slot: MealSlot): MealKind {
  if (slot === 'lanche_manha' || slot === 'lanche_tarde') return 'lanche';
  return slot;
}

export interface DietFilter {
  dietStyle: DietStyle;
  restrictions: Restriction[];
  dislikes: string[];
  useSupplements?: boolean;
}

/** O alimento é compatível com o estilo alimentar, as restrições e as preferências? */
export function isAllowed(food: Food, p: DietFilter): boolean {
  const t = food.tags;
  if (p.dislikes.includes(food.id)) return false;
  if (p.dietStyle === 'vegan' && (t.includes('meat') || t.includes('fish') || t.includes('egg') || t.includes('dairy') || t.includes('honey'))) {
    return false;
  }
  if (p.dietStyle === 'vegetarian' && (t.includes('meat') || t.includes('fish'))) return false;
  if (p.dietStyle === 'pescatarian' && t.includes('meat')) return false;
  if (p.restrictions.includes('lactose') && t.includes('lactose')) return false;
  if (p.restrictions.includes('gluten') && t.includes('gluten')) return false;
  if (p.useSupplements === false && t.includes('suplemento')) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Medidas caseiras
// ---------------------------------------------------------------------------

const PLURAL: Record<string, string> = {
  colher: 'colheres',
  concha: 'conchas',
  fatia: 'fatias',
  unidade: 'unidades',
  pedaço: 'pedaços',
  bife: 'bifes',
  filé: 'filés',
  xícara: 'xícaras',
  copo: 'copos',
  pote: 'potes',
  punhado: 'punhados',
  escumadeira: 'escumadeiras',
  pegador: 'pegadores',
  prato: 'pratos',
  rodela: 'rodelas',
  lata: 'latas',
  dose: 'doses',
  bola: 'bolas',
  quadradinho: 'quadradinhos',
  peça: 'peças',
  porção: 'porções',
  tigela: 'tigelas',
  cacho: 'cachos',
  frasco: 'frascos',
  ponta: 'pontas',
  posta: 'postas',
  barra: 'barras',
  pacote: 'pacotes',
  folhas: 'folhas',
  long: 'long',
  cheia: 'cheias',
  média: 'médias',
  médio: 'médios',
  pequena: 'pequenas',
  pequeno: 'pequenos',
  grande: 'grandes',
  rasa: 'rasas',
  meia: 'meias',
};

export function pluralize(label: string): string {
  const paren = label.indexOf('(');
  const head = paren >= 0 ? label.slice(0, paren).trimEnd() : label;
  const tail = paren >= 0 ? ' ' + label.slice(paren) : '';
  const words = head.split(' ');
  // pluraliza a primeira palavra e adjetivos que concordam com ela
  const out = words.map((w, i) => {
    if (i === 0) return PLURAL[w] ?? w;
    if (['cheia', 'média', 'médio', 'pequena', 'pequeno', 'grande', 'rasa'].includes(w)) return PLURAL[w];
    return w;
  });
  return out.join(' ') + tail;
}

export function formatCount(n: number): string {
  const whole = Math.floor(n + 1e-9);
  const half = n - whole >= 0.5 - 1e-9;
  if (whole === 0 && half) return '½';
  return half ? `${whole}½` : `${whole}`;
}

/**
 * Converte gramas na medida caseira mais "redonda" (ex.: 90 g de arroz -> "2 colheres de servir").
 * Retorna null quando nenhuma medida fica razoável.
 */
export function householdMeasure(food: Pick<Food, 'measures' | 'unit'>, grams: number): { count: number; label: string; text: string } | null {
  const options = food.unit ? [food.unit, ...food.measures] : food.measures;
  let best: { count: number; label: string; err: number } | null = null;
  for (const m of options) {
    if (!m.g) continue;
    const raw = grams / m.g;
    const count = Math.max(0.5, Math.round(raw * 2) / 2);
    if (count > 8) continue;
    const err = Math.abs(count * m.g - grams) / Math.max(grams, 1);
    // pequena preferência por contagens inteiras e entre 1 e 4
    const penalty = err + (count % 1 ? 0.03 : 0) + (count > 4 ? 0.05 : 0) + (count < 1 ? 0.04 : 0);
    if (!best || penalty < best.err) best = { count, label: m.label, err: penalty };
  }
  if (!best || best.err > 0.35) return null;
  const label = best.count > 1 ? pluralize(best.label) : best.label;
  return { count: best.count, label, text: `${formatCount(best.count)} ${label}` };
}
