import type { Food } from './food';
import { normalize } from './search';

/**
 * Leitor de refeição em texto livre, sem IA: "2 ovos, 1 pão francês e 200 ml de leite".
 * Reconhece quantidades (números, frações, "meia", "duas"), unidades e medidas caseiras do catálogo.
 */

/** Item de refeição analisado (mesmo formato da resposta da IA). */
export interface MealItem {
  food_id: string;
  name: string;
  grams: number;
  household: string;
  confidence: 'alta' | 'media' | 'baixa';
  kcal_100g: number;
  protein_100g: number;
  carbs_100g: number;
  fat_100g: number;
  fiber_100g: number;
}

const NUMBER_WORDS: Record<string, number> = {
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  meio: 0.5,
  meia: 0.5,
};

/** Unidades reconhecidas: palavra-chave -> trechos que procuramos nas medidas do alimento. */
const UNITS: { re: RegExp; keys: string[]; grams?: number }[] = [
  { re: /^(kg|quilos?)\b/, keys: [], grams: 1000 },
  { re: /^(g|gr|gramas?)\b/, keys: [], grams: 1 },
  { re: /^(ml|mls)\b/, keys: [], grams: 1 },
  { re: /^(l|litros?)\b/, keys: [], grams: 1000 },
  { re: /^colher(es)? de servir\b/, keys: ['colher de servir'] },
  { re: /^colher(es)? de sopa\b/, keys: ['colher de sopa'], grams: 15 },
  { re: /^colher(es)? de cha\b/, keys: ['colher de chá'], grams: 5 },
  { re: /^colher(es)?\b/, keys: ['colher de sopa', 'colher'], grams: 15 },
  { re: /^conchas?\b/, keys: ['concha'], grams: 100 },
  { re: /^escumadeiras?\b/, keys: ['escumadeira'], grams: 90 },
  { re: /^fatias?\b/, keys: ['fatia'], grams: 25 },
  { re: /^(xicaras?|xicrinhas?)\b/, keys: ['xícara'], grams: 160 },
  { re: /^(copos?)\b/, keys: ['copo'], grams: 200 },
  { re: /^(potes?|potinhos?)\b/, keys: ['pote'], grams: 170 },
  { re: /^(files?|bifes?)\b/, keys: ['filé', 'bife'], grams: 100 },
  { re: /^(pedacos?)\b/, keys: ['pedaço'], grams: 80 },
  { re: /^(scoops?|dosadores?)\b/, keys: ['scoop', 'dosador'], grams: 30 },
  { re: /^(unidades?|un)\b/, keys: ['unidade'] },
  { re: /^(pratos?)\b/, keys: [], grams: 400 },
];

function parseQuantity(s: string): { n: number | null; rest: string } {
  const m = s.match(/^(\d+(?:[.,]\d+)?)(?:\s*\/\s*(\d+))?\s*/);
  if (m) {
    const a = Number(m[1].replace(',', '.'));
    const n = m[2] ? a / Number(m[2]) : a;
    return { n, rest: s.slice(m[0].length) };
  }
  const w = s.match(/^([a-z]+)\s+/);
  if (w && NUMBER_WORDS[w[1]] != null) {
    let n = NUMBER_WORDS[w[1]];
    let rest = s.slice(w[0].length);
    const half = rest.match(/^e meia?\s+/);
    if (half) {
      n += 0.5;
      rest = rest.slice(half[0].length);
    }
    return { n, rest };
  }
  return { n: null, rest: s };
}

/** Minúsculas e sem acentos, mas mantendo a pontuação (vírgulas e frações importam aqui). */
function soft(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function splitChunks(text: string): string[] {
  return soft(text)
    .split(/,(?!\d)|;|\+|\n|\s+e\s+|\s+mais\s+|\s+com\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Versão no singular de cada palavra ("ovos cozidos" -> "ovo cozido"). */
function singular(q: string): string {
  return q
    .split(' ')
    .map((w) => (w.length <= 3 ? w : w.replace(/oes$/, 'ao').replace(/aes$/, 'ao').replace(/(r|z)es$/, '$1').replace(/is$/, 'l').replace(/s$/, '')))
    .join(' ');
}

export function parseMealText(text: string, search: (q: string, limit?: number) => Food[]): { items: MealItem[]; missing: string[] } {
  const items: MealItem[] = [];
  const missing: string[] = [];
  for (const chunk of splitChunks(text)) {
    const q = parseQuantity(chunk);
    const n = q.n;
    let rest = normalize(q.rest);
    let unitGrams: number | undefined;
    let unitKeys: string[] = [];
    let explicitGrams = false;
    for (const u of UNITS) {
      const m = rest.match(u.re);
      if (m) {
        unitKeys = u.keys;
        unitGrams = u.grams;
        explicitGrams = !u.keys.length;
        rest = rest.slice(m[0].length).replace(/^\s*(de|do|da|dos|das)\s+/, '');
        break;
      }
    }
    rest = rest.replace(/^(de|do|da)\s+/, '').trim();
    if (!rest) continue;
    const food = search(rest, 3)[0] ?? search(singular(rest), 3)[0];
    if (!food) {
      missing.push(q.rest.trim());
      continue;
    }
    const qty = n ?? 1;
    let grams: number;
    let household: string;
    if (explicitGrams && unitGrams) {
      grams = qty * unitGrams;
      household = `${Math.round(grams)} g`;
    } else if (unitKeys.length) {
      const measure = food.measures.find((m) => unitKeys.some((k) => normalize(m.label).includes(normalize(k))));
      const g = measure?.g ?? unitGrams ?? food.portion[1];
      grams = qty * g;
      household = `${fmtQty(qty)} ${measure?.label ?? unitKeys[0]}`;
    } else if (n != null && food.unit) {
      grams = qty * food.unit.g;
      household = `${fmtQty(qty)} ${food.unit.label}`;
    } else {
      grams = qty * food.portion[1];
      household = n != null ? `${fmtQty(qty)} porção` : 'porção típica';
    }
    items.push({
      food_id: food.id,
      name: food.name,
      grams: Math.max(1, Math.round(grams)),
      household,
      confidence: n != null ? 'alta' : 'media',
      kcal_100g: food.per100.kcal,
      protein_100g: food.per100.p,
      carbs_100g: food.per100.c,
      fat_100g: food.per100.f,
      fiber_100g: food.per100.fib,
    });
  }
  return { items, missing };
}

function fmtQty(n: number): string {
  if (n === 0.5) return '½';
  if (Number.isInteger(n)) return String(n);
  return String(n).replace('.', ',');
}
