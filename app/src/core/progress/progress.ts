import { KCAL_PER_KG, clamp } from '../nutrition/energy';
import { balanceManualTargets, minimumKcal } from '../nutrition/targets';
import type { Goal, Macros, Sex } from '../types';
import { daysBetween } from '../dates';

/**
 * Progresso e ajuste semanal adaptativo.
 * Todas as constantes devem ser revisadas pelo nutricionista responsável técnico.
 */

export interface WeighIn {
  date: string; // AAAA-MM-DD
  kg: number;
}

export interface TrendPoint extends WeighIn {
  trend: number;
}

/**
 * Peso de tendência: média móvel exponencial que dá mais peso às pesagens recentes
 * e filtra a oscilação diária de água e sal. Considera dias sem pesagem.
 */
export function trendSeries(weighIns: WeighIn[], alpha = 0.1): TrendPoint[] {
  const sorted = [...weighIns].sort((a, b) => a.date.localeCompare(b.date));
  const out: TrendPoint[] = [];
  let trend: number | null = null;
  let last: string | null = null;
  for (const w of sorted) {
    if (trend == null || last == null) {
      trend = w.kg;
    } else {
      const gap = Math.max(1, daysBetween(last, w.date));
      const a = 1 - Math.pow(1 - alpha, gap);
      trend = trend + a * (w.kg - trend);
    }
    last = w.date;
    out.push({ ...w, trend: Math.round(trend * 100) / 100 });
  }
  return out;
}

/** Variação do peso de tendência por semana (kg) entre duas datas, usando os pontos mais próximos. */
export function weeklyRate(trend: TrendPoint[], days = 14): number | null {
  if (trend.length < 2) return null;
  const end = trend[trend.length - 1];
  const startTarget = end.date;
  const candidates = trend.filter((t) => daysBetween(t.date, startTarget) >= Math.min(days, 7));
  if (!candidates.length) return null;
  // ponto mais próximo de "days" dias atrás
  const start = candidates.reduce((best, t) =>
    Math.abs(daysBetween(t.date, startTarget) - days) < Math.abs(daysBetween(best.date, startTarget) - days) ? t : best,
  );
  const span = daysBetween(start.date, end.date);
  if (span < 7) return null;
  return ((end.trend - start.trend) / span) * 7;
}

export interface DayIntake {
  date: string;
  kcal: number;
  /** O dia foi registrado de forma completa (ou o usuário seguiu o plano). */
  complete: boolean;
}

export interface ExpenditureEstimate {
  tdee: number;
  method: 'formula' | 'blend' | 'data';
  /** 0 a 1: quanto do valor vem dos dados reais. */
  dataWeight: number;
  loggedDays: number;
  avgIntake: number | null;
}

/**
 * Gasto real estimado = ingestão média − (variação do peso de tendência × 7.700) ÷ dias.
 * Nas primeiras semanas é misturado com a fórmula, até haver dados suficientes.
 */
export function estimateExpenditure(opts: {
  trend: TrendPoint[];
  intake: DayIntake[];
  formulaTdee: number;
  windowDays?: number;
}): ExpenditureEstimate {
  const windowDays = opts.windowDays ?? 21;
  const { trend, formulaTdee } = opts;
  if (trend.length < 2) return { tdee: formulaTdee, method: 'formula', dataWeight: 0, loggedDays: 0, avgIntake: null };
  const endDate = trend[trend.length - 1].date;
  const inWindow = trend.filter((t) => daysBetween(t.date, endDate) <= windowDays);
  const first = inWindow[0];
  const last = inWindow[inWindow.length - 1];
  const span = daysBetween(first.date, last.date);
  const days = opts.intake.filter((d) => d.complete && d.date >= first.date && d.date <= last.date);
  const loggedDays = days.length;
  if (span < 7 || loggedDays < 7) {
    return { tdee: formulaTdee, method: 'formula', dataWeight: 0, loggedDays, avgIntake: loggedDays ? avg(days.map((d) => d.kcal)) : null };
  }
  const avgIntake = avg(days.map((d) => d.kcal));
  const dataTdeeRaw = avgIntake - ((last.trend - first.trend) * KCAL_PER_KG) / span;
  const dataTdee = clamp(dataTdeeRaw, formulaTdee * 0.7, formulaTdee * 1.4);
  const dataWeight = clamp((loggedDays - 7) / 14, 0, 1) * clamp(span / 14, 0, 1);
  const tdee = dataWeight * dataTdee + (1 - dataWeight) * formulaTdee;
  return {
    tdee: Math.round(tdee),
    method: dataWeight >= 0.99 ? 'data' : 'blend',
    dataWeight: Math.round(dataWeight * 100) / 100,
    loggedDays,
    avgIntake: Math.round(avgIntake),
  };
}

export interface CheckinInput {
  goal: Goal;
  /** % do peso por semana desejado (0 em manutenção). */
  pacePct: number;
  sex: Sex;
  bmr: number;
  trendKg: number;
  /** Variação real do peso de tendência (kg por semana). */
  weeklyRateKg: number | null;
  current: Macros;
  expenditure: ExpenditureEstimate;
  /** Dias com registro completo nos últimos 7. */
  loggedDaysLast7: number;
  /** Semanas desde o início do plano (ou do último ajuste). */
  weeksOnPlan: number;
}

export type CheckinAction = 'keep' | 'decrease' | 'increase' | 'wait';

export interface CheckinSuggestion {
  action: CheckinAction;
  deltaKcal: number;
  newTargets: Macros;
  /** Uma frase explicando a sugestão. */
  message: string;
  targetRateKg: number;
}

export const MIN_STEP = 100;
export const MAX_STEP = 200;

export function weeklyCheckin(input: CheckinInput): CheckinSuggestion {
  const targetRateKg =
    input.goal === 'lose'
      ? -(input.trendKg * input.pacePct) / 100
      : input.goal === 'gain'
        ? (input.trendKg * input.pacePct) / 100
        : 0;
  const keep = (action: CheckinAction, message: string): CheckinSuggestion => ({
    action,
    deltaKcal: 0,
    newTargets: { ...input.current },
    message,
    targetRateKg: round2(targetRateKg),
  });

  if (input.loggedDaysLast7 < 4) {
    return keep('wait', 'Registre pelo menos 4 dias completos na semana para eu conseguir ajustar suas metas com segurança.');
  }
  if (input.weeksOnPlan < 2 || input.weeklyRateKg == null) {
    return keep('wait', 'Ainda é cedo para ajustar: nas primeiras semanas o peso oscila muito por causa de água e glicogênio.');
  }

  const rate = input.weeklyRateKg;
  const rateTxt = describeRate(rate);
  const targetTxt = describeRate(targetRateKg);
  const desiredDelta = (targetRateKg * KCAL_PER_KG) / 7;
  const ideal = input.expenditure.tdee + desiredDelta;
  let diff = ideal - input.current.kcal;

  // Segurança: perda acima de 1% do peso por semana sempre gera aumento.
  const tooFast = rate < -(input.trendKg * 0.01);
  if (tooFast && diff < MIN_STEP) diff = 150;

  // Só ajusta quando o peso real também está fora da meta, na mesma direção (evita reagir a ruído).
  const offTarget = rate - targetRateKg; // > 0: subindo mais (ou descendo menos) que o desejado
  const tolerance = 0.1 + 0.2 * Math.abs(targetRateKg);
  const agrees = (offTarget > 0 && diff < 0) || (offTarget < 0 && diff > 0);
  const floor = minimumKcal(input.sex, input.bmr);
  if (!tooFast && (Math.abs(diff) < MIN_STEP || Math.abs(offTarget) < tolerance || !agrees)) {
    if (Math.abs(offTarget) < tolerance) {
      const msg =
        targetRateKg === 0
          ? `Seu peso está estável (${rateTxt}). Vamos manter as metas desta semana.`
          : `Seu ritmo está próximo da meta (${rateTxt}; meta ${targetTxt}). Vamos manter as metas desta semana.`;
      return keep('keep', msg);
    }
    return keep(
      'keep',
      `Seu peso variou ${rateTxt} e ${targetRateKg === 0 ? 'o objetivo é manter' : `a meta é ${targetTxt}`}, mas pelo que você registrou as calorias atuais já devem chegar lá. Vamos manter mais uma semana e reavaliar.`,
    );
  }
  let step = Math.sign(diff) * clamp(Math.round(Math.abs(diff) / 50) * 50, MIN_STEP, MAX_STEP);
  let newKcal = input.current.kcal + step;
  if (newKcal < floor) {
    newKcal = Math.max(floor, input.current.kcal);
    step = newKcal - input.current.kcal;
    if (step >= 0) {
      return keep(
        'keep',
        'Suas calorias já estão no piso de segurança. Para acelerar, aumente o gasto (passos, cardio leve) em vez de comer menos.',
      );
    }
  }
  const newTargets = balanceManualTargets({ kcal: newKcal, protein: input.current.protein, fat: input.current.fat });
  const action: CheckinAction = step < 0 ? 'decrease' : 'increase';
  const verb = step < 0 ? 'reduzir' : 'aumentar';
  const message =
    input.goal === 'maintain' || input.goal === 'recomp'
      ? `Seu peso está variando ${rateTxt}, e o objetivo é manter. Sugiro ${verb} ${Math.abs(step)} kcal por dia (de ${fmt(input.current.kcal)} para ${fmt(newTargets.kcal)}).`
      : `Nas últimas semanas seu peso variou ${rateTxt}, e a meta é ${targetTxt}. Sugiro ${verb} ${Math.abs(step)} kcal por dia (de ${fmt(input.current.kcal)} para ${fmt(newTargets.kcal)}).`;
  return { action, deltaKcal: newTargets.kcal - input.current.kcal, newTargets, message, targetRateKg: round2(targetRateKg) };
}

function describeRate(kg: number): string {
  const abs = Math.abs(kg);
  if (abs < 0.05) return 'quase nada por semana';
  const v = abs.toFixed(2).replace('.', ',').replace(/0$/, '');
  return `${kg < 0 ? '−' : '+'}${v} kg por semana`;
}

function fmt(n: number) {
  return Math.round(n).toLocaleString('pt-BR');
}

function avg(v: number[]) {
  return v.reduce((a, b) => a + b, 0) / v.length;
}

function round2(v: number) {
  return Math.round(v * 100) / 100;
}
