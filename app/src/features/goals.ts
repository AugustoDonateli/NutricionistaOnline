import { computeTargets, splitTrainingRest, type DailyTargets } from '@/core/nutrition/targets';
import { distributeMeals, slotsForMeals, type MealTargets } from '@/core/nutrition/meals';
import { parseISODate, today } from '@/core/dates';
import type { Macros } from '@/core/types';
import type { Goals, GoalChangeReason, UserProfile } from '@/state/profile';

/** Dias de treino padrão para N treinos por semana (0 = segunda). */
export function defaultTrainingWeekdays(n: number): number[] {
  const table: Record<number, number[]> = {
    0: [],
    1: [2],
    2: [0, 3],
    3: [0, 2, 4],
    4: [0, 1, 3, 4],
    5: [0, 1, 2, 3, 4],
    6: [0, 1, 2, 3, 4, 5],
    7: [0, 1, 2, 3, 4, 5, 6],
  };
  return table[Math.max(0, Math.min(7, Math.round(n)))];
}

export function weekdayIndex(date: string): number {
  return (parseISODate(date).getDay() + 6) % 7;
}

export function isTrainingDay(profile: Pick<UserProfile, 'trainingWeekdays'>, date: string): boolean {
  return profile.trainingWeekdays.includes(weekdayIndex(date));
}

/** Calcula metas a partir do perfil. Mantém o histórico anterior. */
export function buildGoals(profile: UserProfile, prev: Goals | null, reason: GoalChangeReason): Goals {
  const computed = computeTargets(profile);
  const date = today();
  const base = computed.targets;
  return {
    mode: 'auto',
    base,
    computed,
    startedAt: reason === 'inicio' || !prev ? date : prev.startedAt,
    lastChangeAt: date,
    history: [...(prev?.history ?? []), { date, reason, kcal: base.kcal, protein: base.protein, carbs: base.carbs, fat: base.fat }].slice(-60),
  };
}

/** Aplica metas novas (manuais ou do ajuste semanal). */
export function withNewTargets(goals: Goals, m: Macros, reason: GoalChangeReason, note?: string): Goals {
  const date = today();
  const ratio = goals.base.kcal > 0 ? m.kcal / goals.base.kcal : 1;
  return {
    ...goals,
    mode: reason === 'manual' ? 'manual' : goals.mode,
    base: { ...goals.base, ...m, fiber: Math.round((m.kcal / 1000) * 14), waterMl: goals.base.waterMl },
    lastChangeAt: date,
    history: [...goals.history, { date, reason, note, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat }].slice(-60),
    computed: goals.computed && reason === 'ajuste' ? { ...goals.computed, kcalDelta: Math.round(goals.computed.kcalDelta + (ratio - 1) * goals.base.kcal) } : goals.computed,
  };
}

/** Metas do dia (dia de treino pode ter mais carboidrato). */
export function targetsForDate(goals: Goals, profile: UserProfile, date: string): DailyTargets {
  if (!profile.carbCycling) return goals.base;
  const split = splitTrainingRest(goals.base, profile.trainingWeekdays.length, true);
  const t = isTrainingDay(profile, date) ? split.training : split.rest;
  return { ...goals.base, ...t };
}

export function mealTargetsForDate(goals: Goals, profile: UserProfile, date: string): MealTargets[] {
  const day = targetsForDate(goals, profile, date);
  const training = isTrainingDay(profile, date);
  return distributeMeals(day, slotsForMeals(profile.mealsPerDay), training ? profile.trainingTime : 'variado');
}
