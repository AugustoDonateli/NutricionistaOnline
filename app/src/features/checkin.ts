import { addDays, daysBetween, today, weekStart } from '@/core/dates';
import { computeTargets, defaultPace } from '@/core/nutrition/targets';
import { estimateExpenditure, trendSeries, weeklyCheckin, weeklyRate, type CheckinSuggestion, type DayIntake, type ExpenditureEstimate, type TrendPoint } from '@/core/progress/progress';
import { useDiary } from '@/state/diary';
import { live } from '@/state/persist';
import { useProfile } from '@/state/profile';
import { useProgress } from '@/state/progress';
import { targetsForDate } from './goals';

export interface CheckinData {
  weekStart: string;
  trend: TrendPoint[];
  rate: number | null;
  expenditure: ExpenditureEstimate;
  intake: DayIntake[];
  loggedLast7: number;
  avgKcalLast7: number | null;
  suggestion: CheckinSuggestion;
  formulaTdee: number;
}

/** Ingestão por dia (com o critério de "dia completo"). */
export function intakeByDay(from: string, to: string): DayIntake[] {
  const { profile, goals } = useProfile.getState();
  const entries = live(useDiary.getState().entries);
  const byDay = new Map<string, { kcal: number; slots: Set<string> }>();
  for (const e of entries) {
    if (e.date < from || e.date > to) continue;
    const d = byDay.get(e.date) ?? { kcal: 0, slots: new Set() };
    d.kcal += e.macros.kcal;
    d.slots.add(e.slot);
    byDay.set(e.date, d);
  }
  const out: DayIntake[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const v = byDay.get(d);
    if (!v) continue;
    const target = profile && goals ? targetsForDate(goals, profile, d).kcal : 2000;
    const meals = profile?.mealsPerDay ?? 5;
    const complete = v.slots.size >= Math.max(2, meals - 2) && v.kcal >= target * 0.6;
    out.push({ date: d, kcal: Math.round(v.kcal), complete });
  }
  return out;
}

export function buildCheckin(ref = today()): CheckinData | null {
  const { profile, goals } = useProfile.getState();
  if (!profile || !goals) return null;
  const weights = live(useProgress.getState().weights).map((w) => ({ date: w.date, kg: w.kg }));
  const trend = trendSeries(weights.filter((w) => w.date <= ref));
  const rate = weeklyRate(trend);
  const from = addDays(ref, -27);
  const intake = intakeByDay(from, ref);
  const trendKg = trend.length ? trend[trend.length - 1].trend : profile.weightKg;
  const formula = computeTargets({ ...profile, weightKg: trendKg });
  const expenditure = estimateExpenditure({ trend, intake, formulaTdee: formula.tdee });
  const last7 = intake.filter((d) => d.date > addDays(ref, -7));
  const loggedLast7 = last7.filter((d) => d.complete).length;
  const avgKcalLast7 = last7.length ? Math.round(last7.reduce((s, d) => s + d.kcal, 0) / last7.length) : null;
  const pace = profile.goal === 'lose' || profile.goal === 'gain' ? profile.pacePct ?? defaultPace(profile.goal, profile.experience) : 0;
  const suggestion = weeklyCheckin({
    goal: profile.goal,
    pacePct: pace,
    sex: profile.sex,
    bmr: formula.bmr,
    trendKg,
    weeklyRateKg: rate,
    current: goals.base,
    expenditure,
    loggedDaysLast7: loggedLast7,
    weeksOnPlan: daysBetween(goals.lastChangeAt, ref) / 7,
  });
  return { weekStart: weekStart(ref), trend, rate, expenditure, intake, loggedLast7, avgKcalLast7, suggestion, formulaTdee: formula.tdee };
}

/** O ajuste da semana está disponível? (uma vez por semana, depois de 7 dias de plano) */
export function checkinDue(ref = today()): boolean {
  const { goals, onboarded } = useProfile.getState();
  if (!onboarded || !goals) return false;
  if (daysBetween(goals.startedAt, ref) < 7) return false;
  const ws = weekStart(ref);
  return !live(useProgress.getState().checkins).some((c) => c.weekStart === ws);
}
