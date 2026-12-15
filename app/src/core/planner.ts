import type { FoodIndex, MarketItem } from './food';
import { slotKind } from './food';
import type { MealTargets } from './nutrition/meals';
import type { ComposeContext, Plate } from './plate/compose';
import { composeMeal, solvePlate } from './plate/compose';
import type { MealSlot } from './types';

/**
 * Cardápio do dia e da semana.
 * Usa o montador para cada refeição, variando os alimentos entre refeições e dias,
 * respeitando refeições travadas (favoritas) e priorizando a despensa.
 */

export interface PlannedMeal {
  slot: MealSlot;
  tag?: 'pre' | 'pos';
  plate: Plate;
  locked?: boolean;
}

export interface PlanDayOptions {
  date: string;
  meals: MealTargets[];
  /** Refeições já existentes que não podem mudar. */
  locked?: Partial<Record<MealSlot, Plate>>;
  /** Refeições favoritas que se repetem todos os dias (itens são reajustados à meta do dia). */
  repeat?: Partial<Record<MealSlot, Plate>>;
  /** Para gerar uma variação diferente do mesmo dia. */
  variant?: number;
}

export function planDay(opts: PlanDayOptions, ctx: ComposeContext): PlannedMeal[] {
  const recent = new Map(ctx.recent);
  const out: PlannedMeal[] = [];
  for (const m of opts.meals) {
    const locked = opts.locked?.[m.slot];
    if (locked) {
      out.push({ slot: m.slot, tag: m.tag, plate: locked, locked: true });
      bump(recent, locked, 2);
      continue;
    }
    const repeat = opts.repeat?.[m.slot];
    if (repeat) {
      const plate = solvePlate(
        repeat.templateId,
        repeat.container,
        repeat.items.map((i) => ({ ...i, locked: false })),
        m.targets,
        ctx,
      );
      out.push({ slot: m.slot, tag: m.tag, plate, locked: true });
      bump(recent, plate, 2);
      continue;
    }
    const plate = composeMeal(
      { kind: slotKind(m.slot), targets: m.targets, tag: m.tag },
      { ...ctx, recent, seed: `${ctx.seed}|${opts.date}|${m.slot}|${opts.variant ?? 0}` },
    );
    if (plate) {
      out.push({ slot: m.slot, tag: m.tag, plate });
      // dentro do mesmo dia, repetir é mais penalizado
      bump(recent, plate, 2);
    }
  }
  return out;
}

export function planWeek(
  days: { date: string; meals: MealTargets[]; locked?: Partial<Record<MealSlot, Plate>> }[],
  ctx: ComposeContext,
  repeat?: Partial<Record<MealSlot, Plate>>,
): Record<string, PlannedMeal[]> {
  let recent = new Map(ctx.recent);
  const result: Record<string, PlannedMeal[]> = {};
  for (const d of days) {
    const dayPlan = planDay({ date: d.date, meals: d.meals, locked: d.locked, repeat }, { ...ctx, recent });
    result[d.date] = dayPlan;
    // decaimento: o que foi usado ontem pesa mais que o da semana passada
    const next = new Map<string, number>();
    for (const [k, v] of recent) if (v * 0.5 >= 0.25) next.set(k, v * 0.5);
    for (const pm of dayPlan) bump(next, pm.plate, 1);
    recent = next;
  }
  return result;
}

function bump(map: Map<string, number>, plate: Plate, by: number) {
  for (const it of plate.items) map.set(it.foodId, (map.get(it.foodId) ?? 0) + by);
}

// ---------------------------------------------------------------------------
// Consumo de itens de mercado (lista de compras e baixa na despensa)
// ---------------------------------------------------------------------------

/** Quanto de cada item de mercado (cru/inteiro) um prato consome. */
export function marketUsage(plate: Pick<Plate, 'items'>, catalog: FoodIndex): Map<string, number> {
  const usage = new Map<string, number>();
  for (const it of plate.items) {
    const f = catalog.get(it.foodId);
    if (!f?.market) continue;
    usage.set(f.market.id, (usage.get(f.market.id) ?? 0) + it.grams * f.market.factor);
  }
  return usage;
}

export interface ShoppingLine {
  marketId: string;
  name: string;
  cat: MarketItem['cat'];
  neededG: number;
  pantryG: number;
  buyG: number;
  /** Ex.: 2 × "pacote 1 kg". */
  units?: { count: number; label: string };
  cost: number;
}

export interface ShoppingList {
  lines: ShoppingLine[];
  total: number;
  /** Custo do que será consumido no período (não do que se compra). */
  consumedCost: number;
}

export const CAT_LABEL: Record<MarketItem['cat'], string> = {
  hortifruti: 'Hortifrúti',
  acougue: 'Açougue',
  peixaria: 'Peixaria',
  mercearia: 'Mercearia',
  laticinios: 'Laticínios e ovos',
  padaria: 'Padaria',
  frios: 'Frios',
  bebidas: 'Bebidas',
};

export const CAT_ORDER: MarketItem['cat'][] = ['hortifruti', 'acougue', 'peixaria', 'laticinios', 'frios', 'padaria', 'mercearia', 'bebidas'];

export function buildShoppingList(
  plates: Pick<Plate, 'items'>[],
  catalog: FoodIndex,
  market: Map<string, MarketItem>,
  pantry: Map<string, number>,
  price: (marketId: string) => number | undefined,
): ShoppingList {
  const need = new Map<string, number>();
  for (const p of plates) for (const [id, g] of marketUsage(p, catalog)) need.set(id, (need.get(id) ?? 0) + g);
  const lines: ShoppingLine[] = [];
  let consumedCost = 0;
  for (const [id, neededG] of need) {
    const m = market.get(id);
    if (!m) continue;
    const pr = price(id) ?? m.pricePerKg;
    consumedCost += (neededG * pr) / 1000;
    const pantryG = pantry.get(id) ?? 0;
    const missing = Math.max(0, neededG - pantryG);
    if (missing < 1) {
      lines.push({ marketId: id, name: m.name, cat: m.cat, neededG: round(neededG), pantryG: round(pantryG), buyG: 0, cost: 0 });
      continue;
    }
    if (m.unit) {
      const count = Math.max(1, Math.ceil(missing / m.unit.g - 0.05));
      const buyG = count * m.unit.g;
      lines.push({
        marketId: id, name: m.name, cat: m.cat, neededG: round(neededG), pantryG: round(pantryG), buyG,
        units: { count, label: m.unit.label }, cost: round2((buyG * pr) / 1000),
      });
    } else {
      const buyG = Math.ceil(missing / 50) * 50;
      lines.push({ marketId: id, name: m.name, cat: m.cat, neededG: round(neededG), pantryG: round(pantryG), buyG, cost: round2((buyG * pr) / 1000) });
    }
  }
  lines.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || a.name.localeCompare(b.name));
  return { lines, total: round2(lines.reduce((s, l) => s + l.cost, 0)), consumedCost: round2(consumedCost) };
}

/** Dá baixa na despensa quando o usuário segue um prato. Retorna a nova despensa. */
export function deductPantry(pantry: Map<string, number>, plate: Pick<Plate, 'items'>, catalog: FoodIndex): Map<string, number> {
  const next = new Map(pantry);
  for (const [id, g] of marketUsage(plate, catalog)) {
    if (!next.has(id)) continue;
    next.set(id, Math.max(0, (next.get(id) ?? 0) - g));
  }
  return next;
}

function round(v: number) {
  return Math.round(v);
}
function round2(v: number) {
  return Math.round(v * 100) / 100;
}
