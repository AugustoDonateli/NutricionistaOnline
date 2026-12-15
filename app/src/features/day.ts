import { useEffect, useMemo } from 'react';
import type { MealTargets } from '@/core/nutrition/meals';
import { MEAL_DEFAULT_TIME, type MealSlot } from '@/core/types';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { ensureDayPlan, useDayEntries } from './engine';
import { mealTargetsForDate, targetsForDate, isTrainingDay } from './goals';

/** Tudo o que uma tela precisa sobre um dia: metas, cardápio e registros. */
export function useDay(date: string) {
  const profile = useProfile((s) => s.profile);
  const goals = useProfile((s) => s.goals);
  const plan = usePlans((s) => s.days[date]);
  const entries = useDayEntries(date);
  const hasPlan = !!plan && !plan.deleted && plan.meals.length > 0;

  useEffect(() => {
    if (!hasPlan && profile && goals) ensureDayPlan(date);
  }, [date, hasPlan, profile, goals]);

  return useMemo(() => {
    if (!profile || !goals) return null;
    const targets = targetsForDate(goals, profile, date);
    const mealTargets = mealTargetsForDate(goals, profile, date);
    const byTarget = new Map<MealSlot, MealTargets>(mealTargets.map((m) => [m.slot, m]));
    const meals = hasPlan ? plan!.meals : [];
    return {
      profile,
      goals,
      targets,
      mealTargets,
      byTarget,
      plan: hasPlan ? plan! : null,
      meals,
      entries,
      training: isTrainingDay(profile, date),
      followed: plan?.followed ?? {},
    };
  }, [profile, goals, date, plan, hasPlan, entries]);
}

/** Próxima refeição a fazer (pelo horário e pelo que já foi registrado). */
export function nextMealSlot(slots: MealSlot[], done: (s: MealSlot) => boolean, now = new Date()): MealSlot | null {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const pending = slots.filter((s) => !done(s));
  if (!pending.length) return null;
  const upcoming = pending.find((s) => MEAL_DEFAULT_TIME[s] >= minutes - 90);
  return upcoming ?? pending[pending.length - 1];
}

export function formatTime(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
