import { useMemo } from 'react';
import { addDays, daysBetween, today } from '@/core/dates';
import { macrosFor, slotKind, sumMacros, type Food, type FoodIndex } from '@/core/food';
import { planDay, planWeek, type PlannedMeal } from '@/core/planner';
import { composeMeal, solvePlate, type ComposeContext, type Plate } from '@/core/plate/compose';
import { createSearchIndex, type SearchIndex } from '@/core/search';
import type { MacrosWithFiber, MealSlot } from '@/core/types';
import { ZERO_MACROS } from '@/core/types';
import { BASE_FOODS, catalogWith, defaultPrice } from '@/data/catalog';
import { deductPantry } from '@/core/planner';
import { uid } from '@/lib/id';
import { useDiary, type LogEntry, type LogSource } from '@/state/diary';
import { useFoods, type CustomFood } from '@/state/foods';
import { usePantry } from '@/state/pantry';
import { usePlans, type DayPlan } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { live, type Coll } from '@/state/persist';
import { mealTargetsForDate } from './goals';

// ---------------------------------------------------------------------------
// Catálogo (base + alimentos do usuário)
// ---------------------------------------------------------------------------

let cache: { custom: Coll<CustomFood> | null; index: FoodIndex; foods: Food[]; search: SearchIndex } | null = null;

function catalogFor(custom: Coll<CustomFood>) {
  if (cache && cache.custom === custom) return cache;
  const list = live(custom) as Food[];
  const foods = [...BASE_FOODS, ...list];
  cache = { custom, index: catalogWith(list), foods, search: createSearchIndex(foods) };
  return cache;
}

export function getCatalog(): FoodIndex {
  return catalogFor(useFoods.getState().custom).index;
}

/** Índice de busca atual (catálogo base + alimentos do usuário), fora de componentes. */
export function getSearch(): SearchIndex {
  return catalogFor(useFoods.getState().custom).search;
}

export function useCatalog() {
  const custom = useFoods((s) => s.custom);
  return catalogFor(custom);
}

// ---------------------------------------------------------------------------
// Contexto do montador
// ---------------------------------------------------------------------------

export function priceFor(marketId: string): number | undefined {
  return usePantry.getState().prices[marketId] ?? defaultPrice(marketId);
}

/** Alimentos usados recentemente (para variar o cardápio). */
function recentMap(before: string): Map<string, number> {
  const map = new Map<string, number>();
  const days = usePlans.getState().days;
  for (let i = 1; i <= 3; i++) {
    const d = days[addDays(before, -i)];
    if (!d || d.deleted) continue;
    const w = 1 / i;
    for (const m of d.meals) for (const it of m.plate.items) map.set(it.foodId, (map.get(it.foodId) ?? 0) + w);
  }
  return map;
}

export function buildComposeContext(date = today(), seedExtra = ''): ComposeContext | null {
  const { profile } = useProfile.getState();
  if (!profile) return null;
  const pantry = usePantry.getState().items;
  return {
    catalog: getCatalog(),
    filter: { dietStyle: profile.dietStyle, restrictions: profile.restrictions, dislikes: profile.dislikes, useSupplements: profile.useSupplements },
    likes: profile.likes,
    budget: profile.budget,
    pantry: new Map(Object.values(pantry).map((p) => [p.marketId, p.grams])),
    price: priceFor,
    recent: recentMap(date),
    seed: `${profile.createdAt}|${seedExtra}`,
  };
}

// ---------------------------------------------------------------------------
// Cardápio do dia
// ---------------------------------------------------------------------------

function repeatPlates(): Partial<Record<MealSlot, Plate>> {
  const { repeat, favorites } = usePlans.getState();
  const out: Partial<Record<MealSlot, Plate>> = {};
  for (const [slot, favId] of Object.entries(repeat) as [MealSlot, string][]) {
    const f = favorites[favId];
    if (f && !f.deleted) out[slot] = f.plate;
  }
  return out;
}

/** Gera (ou devolve) o cardápio de um dia. */
export function ensureDayPlan(date: string): DayPlan | null {
  const existing = usePlans.getState().days[date];
  if (existing && !existing.deleted && existing.meals.length) return existing;
  return generateDay(date);
}

export function generateDay(date: string, opts: { keepLocked?: boolean; variant?: number } = {}): DayPlan | null {
  const { profile, goals } = useProfile.getState();
  if (!profile || !goals) return null;
  const ctx = buildComposeContext(date);
  if (!ctx) return null;
  const meals = mealTargetsForDate(goals, profile, date);
  const prev = usePlans.getState().days[date];
  const locked: Partial<Record<MealSlot, Plate>> = {};
  if (opts.keepLocked && prev && !prev.deleted) {
    for (const m of prev.meals) if (m.locked || prev.followed[m.slot]) locked[m.slot] = m.plate;
  }
  const planned = planDay({ date, meals, locked, repeat: repeatPlates(), variant: opts.variant ?? 0 }, ctx);
  const followed = opts.keepLocked && prev ? prev.followed : {};
  usePlans.getState().setDay({ date, meals: planned, followed, generatedAt: Date.now() });
  return usePlans.getState().days[date];
}

/**
 * Gera vários dias de uma vez, variando os pratos entre os dias.
 * Mantém refeições travadas ou já registradas.
 */
export function generateWeek(dates: string[]) {
  const { profile, goals } = useProfile.getState();
  if (!profile || !goals || !dates.length) return;
  const ctx = buildComposeContext(dates[0], `semana|${Date.now()}`);
  if (!ctx) return;
  const plans = usePlans.getState().days;
  const days = dates.map((date) => {
    const prev = plans[date];
    const locked: Partial<Record<MealSlot, Plate>> = {};
    if (prev && !prev.deleted) for (const m of prev.meals) if (m.locked || prev.followed[m.slot]) locked[m.slot] = m.plate;
    return { date, meals: mealTargetsForDate(goals, profile, date), locked };
  });
  const result = planWeek(days, ctx, repeatPlates());
  for (const d of dates) {
    const prev = plans[d];
    usePlans.getState().setDay({ date: d, meals: result[d] ?? [], followed: prev && !prev.deleted ? prev.followed : {}, generatedAt: Date.now() });
  }
}

/** Garante cardápio para todos os dias (gera só os que faltam, já variando entre si). */
export function ensurePlans(dates: string[]) {
  const days = usePlans.getState().days;
  const missing = dates.filter((d) => !days[d] || days[d].deleted || !days[d].meals.length);
  if (missing.length) generateWeek(missing);
}

/** Coloca um prato (ex.: uma favorita) numa refeição do dia, reajustando as porções à meta dela. */
export function placePlateIn(date: string, slot: MealSlot, plate: Plate): boolean {
  const { profile, goals } = useProfile.getState();
  if (!profile || !goals) return false;
  const mt = mealTargetsForDate(goals, profile, date).find((m) => m.slot === slot);
  if (!mt) return false;
  const solved = solvePlate(plate.templateId, plate.container, plate.items.map((it) => ({ ...it, locked: false })), mt.targets, { catalog: getCatalog(), price: priceFor });
  updateMealPlate(date, slot, solved);
  return true;
}

/** Gera outra opção para uma refeição do dia. */
export function regenerateMeal(date: string, slot: MealSlot, templateId?: string): PlannedMeal | null {
  const { profile, goals } = useProfile.getState();
  if (!profile || !goals) return null;
  const plan = ensureDayPlan(date);
  const ctx = buildComposeContext(date, `${Date.now()}`);
  if (!plan || !ctx) return null;
  const mt = mealTargetsForDate(goals, profile, date).find((m) => m.slot === slot);
  if (!mt) return null;
  const current = plan.meals.find((m) => m.slot === slot);
  const recent = new Map(ctx.recent);
  for (const m of plan.meals) for (const it of m.plate.items) recent.set(it.foodId, (recent.get(it.foodId) ?? 0) + (m.slot === slot ? 3 : 1));
  const plate = composeMeal({ kind: slotKind(slot), targets: mt.targets, tag: mt.tag, templateId }, { ...ctx, recent });
  if (!plate) return null;
  const meal: PlannedMeal = { slot, tag: mt.tag, plate, locked: current?.locked };
  usePlans.getState().setMeal(date, slot, meal);
  return meal;
}

export function updateMealPlate(date: string, slot: MealSlot, plate: Plate, locked?: boolean) {
  const plan = ensureDayPlan(date);
  const cur = plan?.meals.find((m) => m.slot === slot);
  usePlans.getState().setMeal(date, slot, { slot, tag: cur?.tag, plate, locked: locked ?? cur?.locked });
}

export function setMealLocked(date: string, slot: MealSlot, locked: boolean) {
  const plan = usePlans.getState().days[date];
  const cur = plan?.meals.find((m) => m.slot === slot);
  if (cur) usePlans.getState().setMeal(date, slot, { ...cur, locked });
}

// ---------------------------------------------------------------------------
// Diário
// ---------------------------------------------------------------------------

export function entryFor(food: Food, grams: number, date: string, slot: MealSlot, source: LogSource, note?: string): Omit<LogEntry, 'updatedAt'> {
  return {
    id: uid(),
    date,
    slot,
    foodId: food.id,
    grams: Math.round(grams),
    name: food.brand ? `${food.name} (${food.brand})` : food.name,
    macros: roundMacros(macrosFor(food, grams)),
    source,
    createdAt: Date.now(),
    note,
  };
}

export function roundMacros(m: MacrosWithFiber): MacrosWithFiber {
  return {
    kcal: Math.round(m.kcal),
    protein: Math.round(m.protein * 10) / 10,
    carbs: Math.round(m.carbs * 10) / 10,
    fat: Math.round(m.fat * 10) / 10,
    fiber: Math.round(m.fiber * 10) / 10,
  };
}

export function logFoods(items: { food: Food; grams: number }[], date: string, slot: MealSlot, source: LogSource, note?: string): string[] {
  const list = items.map((i) => entryFor(i.food, i.grams, date, slot, source, note));
  useDiary.getState().add(list);
  useFoods.getState().touch(items.map((i) => i.food.id));
  return list.map((l) => l.id);
}

/** Registra no diário a refeição do cardápio ("Comi este prato"). */
export function followMeal(date: string, slot: MealSlot): string[] {
  const plan = usePlans.getState().days[date];
  const meal = plan?.meals.find((m) => m.slot === slot);
  if (!meal) return [];
  const catalog = getCatalog();
  const items = meal.plate.items.map((it) => ({ food: catalog.get(it.foodId), grams: it.grams })).filter((x): x is { food: Food; grams: number } => !!x.food);
  const ids = logFoods(items, date, slot, 'plano');
  usePlans.getState().setFollowed(date, slot, true);
  // baixa na despensa
  const pantry = usePantry.getState();
  const current = new Map(Object.values(pantry.items).map((p) => [p.marketId, p.grams]));
  const next = deductPantry(current, meal.plate, catalog);
  const items2 = { ...pantry.items };
  for (const [id, g] of next) if (items2[id]) items2[id] = { ...items2[id], grams: Math.round(g), updatedAt: Date.now() };
  pantry.replaceItems(items2);
  return ids;
}

export function unfollowMeal(date: string, slot: MealSlot) {
  const entries = live(useDiary.getState().entries).filter((e) => e.date === date && e.slot === slot && e.source === 'plano');
  for (const e of entries) useDiary.getState().remove(e.id);
  usePlans.getState().setFollowed(date, slot, false);
}

export function useDayEntries(date: string) {
  const entries = useDiary((s) => s.entries);
  return useMemo(() => {
    const list = live(entries)
      .filter((e) => e.date === date)
      .sort((a, b) => a.createdAt - b.createdAt);
    const bySlot = new Map<MealSlot, LogEntry[]>();
    for (const e of list) bySlot.set(e.slot, [...(bySlot.get(e.slot) ?? []), e]);
    const totals = list.length ? sumMacros(list.map((e) => e.macros)) : { ...ZERO_MACROS };
    return { list, bySlot, totals };
  }, [entries, date]);
}

/** Dias com registro (para sequência e ajuste semanal). */
export function loggedDays(entries: Coll<LogEntry>): Map<string, number> {
  const map = new Map<string, number>();
  for (const e of live(entries)) map.set(e.date, (map.get(e.date) ?? 0) + e.macros.kcal);
  return map;
}

/** Sequência de dias seguidos com algum registro até hoje (ou ontem). */
export function streak(entries: Coll<LogEntry>, ref = today()): number {
  const days = loggedDays(entries);
  let n = 0;
  let d = days.has(ref) ? ref : addDays(ref, -1);
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function weeksSince(date: string, ref = today()): number {
  return daysBetween(date, ref) / 7;
}
