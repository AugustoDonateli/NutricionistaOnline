import type { Macros, MealSlot, TrainingTime } from '../types';
import { MEAL_DEFAULT_TIME, MEAL_SLOTS } from '../types';

/** Quais refeições existem para cada quantidade de refeições por dia. */
export function slotsForMeals(mealsPerDay: number): MealSlot[] {
  const n = Math.max(3, Math.min(6, Math.round(mealsPerDay)));
  switch (n) {
    case 3:
      return ['cafe', 'almoco', 'jantar'];
    case 4:
      return ['cafe', 'almoco', 'lanche_tarde', 'jantar'];
    case 5:
      return ['cafe', 'lanche_manha', 'almoco', 'lanche_tarde', 'jantar'];
    default:
      return [...MEAL_SLOTS];
  }
}

/** Peso relativo de cada refeição nas calorias do dia. */
export const KCAL_WEIGHT: Record<MealSlot, number> = {
  cafe: 0.22,
  lanche_manha: 0.1,
  almoco: 0.3,
  lanche_tarde: 0.13,
  jantar: 0.25,
  ceia: 0.08,
};

export const TRAINING_START: Record<TrainingTime, number | null> = {
  manha: 8 * 60,
  tarde: 15 * 60 + 30,
  noite: 19 * 60,
  variado: null,
};

export type MealTag = 'pre' | 'pos';

export interface MealTargets {
  slot: MealSlot;
  targets: Macros;
  tag?: MealTag;
}

/**
 * Divide as metas do dia entre as refeições.
 * - Calorias e gordura seguem o peso de cada refeição.
 * - Proteína é distribuída de forma mais uniforme (de 20 a 40 g por refeição principal).
 * - Carboidrato completa as calorias de cada refeição e soma exatamente a meta do dia.
 */
export function distributeMeals(
  day: Macros,
  slots: MealSlot[],
  trainingTime: TrainingTime = 'variado',
): MealTargets[] {
  const n = slots.length;
  const wsum = slots.reduce((s, sl) => s + KCAL_WEIGHT[sl], 0);
  const kShare = slots.map((sl) => KCAL_WEIGHT[sl] / wsum);
  const pShare = kShare.map((k) => 0.5 * k + 0.5 / n);

  const protein = pShare.map((s) => day.protein * s);
  const fat = kShare.map((s) => day.fat * s);
  const carbRaw = kShare.map((s, i) => Math.max(0, (day.kcal * s - protein[i] * 4 - fat[i] * 9) / 4));
  const carbSum = carbRaw.reduce((a, b) => a + b, 0) || 1;
  const carbs = carbRaw.map((c) => (c / carbSum) * day.carbs);

  const P = roundPreservingSum(protein, day.protein);
  const F = roundPreservingSum(fat, day.fat);
  const C = roundPreservingSum(carbs, day.carbs);

  const tags = workoutTags(slots, trainingTime);
  return slots.map((slot, i) => ({
    slot,
    targets: { protein: P[i], carbs: C[i], fat: F[i], kcal: P[i] * 4 + C[i] * 4 + F[i] * 9 },
    tag: tags[slot],
  }));
}

export function workoutTags(slots: MealSlot[], trainingTime: TrainingTime): Partial<Record<MealSlot, MealTag>> {
  const start = TRAINING_START[trainingTime];
  if (start == null) return {};
  const out: Partial<Record<MealSlot, MealTag>> = {};
  const before = slots.filter((s) => MEAL_DEFAULT_TIME[s] <= start - 30);
  const after = slots.filter((s) => MEAL_DEFAULT_TIME[s] >= start + 30);
  if (before.length) out[before[before.length - 1]] = 'pre';
  if (after.length) out[after[0]] = 'pos';
  return out;
}

/** Arredonda uma lista para inteiros mantendo a soma exata (método do maior resto). */
export function roundPreservingSum(values: number[], total: number): number[] {
  const t = Math.round(total);
  const floors = values.map((v) => Math.floor(v));
  let rest = t - floors.reduce((a, b) => a + b, 0);
  const order = values
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);
  const out = [...floors];
  let k = 0;
  while (rest > 0 && order.length) {
    out[order[k % order.length].i] += 1;
    rest -= 1;
    k += 1;
  }
  while (rest < 0 && order.length) {
    const idx = order[order.length - 1 - (k % order.length)].i;
    if (out[idx] > 0) {
      out[idx] -= 1;
      rest += 1;
    }
    k += 1;
  }
  return out;
}
