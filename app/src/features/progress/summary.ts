import { addDays, daysBetween, today } from '@/core/dates';
import { trendSeries, weeklyRate, type TrendPoint } from '@/core/progress/progress';
import { intakeByDay } from '@/features/checkin';
import { targetsForDate } from '@/features/goals';
import { useDiary } from '@/state/diary';
import { live } from '@/state/persist';
import { useProfile } from '@/state/profile';
import { useProgress, type WeightRec } from '@/state/progress';

export function weightTrend(weights: Record<string, WeightRec>): TrendPoint[] {
  return trendSeries(live(weights).map((w) => ({ date: w.date, kg: w.kg })));
}

export interface WeekDay {
  date: string;
  kcal: number;
  protein: number;
  target: number;
  proteinTarget: number;
  logged: boolean;
}

/** Os últimos 7 dias (com hoje) para o gráfico de constância. */
export function lastWeek(ref = today()): WeekDay[] {
  const { profile, goals } = useProfile.getState();
  const entries = live(useDiary.getState().entries);
  const out: WeekDay[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(ref, -i);
    const es = entries.filter((e) => e.date === d);
    const t = profile && goals ? targetsForDate(goals, profile, d) : null;
    out.push({
      date: d,
      kcal: es.reduce((s, e) => s + e.macros.kcal, 0),
      protein: es.reduce((s, e) => s + e.macros.protein, 0),
      target: t?.kcal ?? 2000,
      proteinTarget: t?.protein ?? 120,
      logged: es.length > 0,
    });
  }
  return out;
}

export function progressSummary(ref = today()) {
  const { profile, goals } = useProfile.getState();
  const trend = weightTrend(useProgress.getState().weights);
  const rate = weeklyRate(trend);
  const first = trend[0];
  const last = trend[trend.length - 1];
  const week = lastWeek(ref);
  const logged = week.filter((d) => d.logged);
  const intake = intakeByDay(addDays(ref, -6), ref);
  return {
    trend,
    rate,
    current: last?.trend ?? profile?.weightKg ?? null,
    lastKg: last?.kg ?? null,
    changeKg: first && last ? last.trend - first.trend : null,
    sinceDays: first && last ? daysBetween(first.date, last.date) : 0,
    week,
    loggedDays: logged.length,
    completeDays: intake.filter((d) => d.complete).length,
    avgKcal: logged.length ? Math.round(logged.reduce((s, d) => s + d.kcal, 0) / logged.length) : null,
    avgProtein: logged.length ? Math.round(logged.reduce((s, d) => s + d.protein, 0) / logged.length) : null,
    goals,
    profile,
  };
}
