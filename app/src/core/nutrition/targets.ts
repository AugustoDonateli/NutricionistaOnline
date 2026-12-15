import type { Experience, Goal, Macros, Routine, Sex } from '../types';
import {
  KCAL_PER_KG,
  activityFactor,
  bmi,
  bmrMifflin,
  clamp,
  round,
  weightAtBmi,
} from './energy';

/**
 * Cálculo das metas diárias.
 *
 * TODAS as constantes abaixo são o ponto de partida baseado na literatura
 * e devem ser revisadas pelo nutricionista responsável técnico antes do beta.
 */

export interface TargetsInput {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  /** % do peso por semana. Ignorado em manutenção/recomposição. */
  pacePct?: number;
  experience: Experience;
  routine: Routine;
  trainingDays: number;
  cardioMinutesWeek?: number;
}

export interface DailyTargets extends Macros {
  fiber: number;
  waterMl: number;
}

export interface TargetsResult {
  bmr: number;
  activityFactor: number;
  tdee: number;
  /** Diferença em relação ao gasto: negativa em déficit, positiva em superávit. */
  kcalDelta: number;
  /** Ritmo efetivamente usado (% do peso por semana). 0 em manutenção. */
  pacePct: number;
  /** Variação de peso esperada por semana (kg), negativa para perda. */
  expectedKgPerWeek: number;
  targets: DailyTargets;
  proteinPerKg: number;
  /** Peso usado para proteína e gordura (o próprio peso, ou o de referência se o IMC for alto). */
  referenceWeightKg: number;
  floor: { minKcal: number; applied: boolean };
  /** Explicações curtas, em português, para mostrar ao usuário. */
  notes: string[];
}

export const PACE_LIMITS: Record<'lose' | 'gain', { min: number; max: number }> = {
  lose: { min: 0.25, max: 1.0 },
  gain: { min: 0.15, max: 0.5 },
};

export function defaultPace(goal: Goal, experience: Experience): number {
  if (goal === 'lose') return 0.5;
  if (goal === 'gain') {
    return experience === 'beginner' ? 0.5 : experience === 'intermediate' ? 0.35 : 0.25;
  }
  return 0;
}

/** Déficit nunca maior que 30% do gasto; superávit entre 10% e 20%. */
export const MAX_DEFICIT_FRACTION = 0.3;
export const SURPLUS_RANGE = { min: 0.1, max: 0.2 };

export const PROTEIN_PER_KG: Record<Goal, number> = {
  lose: 2.2,
  recomp: 2.0,
  gain: 1.8,
  maintain: 1.8,
};

export const HIGH_BMI = 30;
export const REFERENCE_BMI = 25;

export const FAT_SHARE = 0.25;
export const FAT_MIN_PER_KG = 0.6;
export const FAT_MAX_SHARE = 0.35;

export const KCAL_FLOOR: Record<Sex, number> = { female: 1200, male: 1500 };

export function minimumKcal(sex: Sex, bmr: number): number {
  return Math.max(KCAL_FLOOR[sex], Math.round(bmr));
}

export function computeTargets(input: TargetsInput): TargetsResult {
  const notes: string[] = [];
  const bmr = bmrMifflin(input.sex, input.weightKg, input.heightCm, input.age);
  const factor = activityFactor(input.routine, input.trainingDays, input.cardioMinutesWeek ?? 0);
  const tdee = bmr * factor;

  // 1) Calorias pelo objetivo
  let pacePct = 0;
  let kcal = tdee;
  if (input.goal === 'lose' || input.goal === 'gain') {
    const lim = PACE_LIMITS[input.goal];
    pacePct = clamp(input.pacePct ?? defaultPace(input.goal, input.experience), lim.min, lim.max);
    const kgPerWeek = (input.weightKg * pacePct) / 100;
    const delta = (kgPerWeek * KCAL_PER_KG) / 7;
    if (input.goal === 'lose') {
      const maxDelta = tdee * MAX_DEFICIT_FRACTION;
      const d = Math.min(delta, maxDelta);
      if (d < delta) {
        notes.push('O déficit foi limitado a 30% do seu gasto para proteger a massa magra.');
      }
      kcal = tdee - d;
    } else {
      const d = clamp(delta, tdee * SURPLUS_RANGE.min, tdee * SURPLUS_RANGE.max);
      kcal = tdee + d;
    }
  }

  // 2) Piso de segurança
  const minKcal = minimumKcal(input.sex, bmr);
  let floorApplied = false;
  if (kcal < minKcal) {
    kcal = minKcal;
    floorApplied = true;
    notes.push(
      'Suas calorias ficaram no piso de segurança. O ritmo de perda será um pouco mais lento, e isso é bom para manter a massa magra.',
    );
  }
  kcal = round(kcal, 10);

  // 3) Proteína
  const bmiNow = bmi(input.weightKg, input.heightCm);
  const referenceWeightKg = bmiNow >= HIGH_BMI ? weightAtBmi(REFERENCE_BMI, input.heightCm) : input.weightKg;
  if (bmiNow >= HIGH_BMI) {
    notes.push('Para proteína e gordura usamos um peso de referência, porque o cálculo pelo peso total superestimaria a necessidade.');
  }
  const proteinPerKg = PROTEIN_PER_KG[input.goal];
  let protein = round(proteinPerKg * referenceWeightKg);

  // 4) Gordura
  let fat = (kcal * FAT_SHARE) / 9;
  fat = Math.max(fat, FAT_MIN_PER_KG * referenceWeightKg);
  fat = Math.min(fat, (kcal * FAT_MAX_SHARE) / 9);
  fat = round(fat);

  // 5) Carboidrato = restante
  let carbs = round((kcal - protein * 4 - fat * 9) / 4);
  if (carbs < 50) {
    // Caso extremo (calorias muito baixas para o peso): reduz proteína até 1,6 g/kg.
    const minProtein = round(1.6 * referenceWeightKg);
    while (carbs < 50 && protein > minProtein) {
      protein -= 5;
      carbs = round((kcal - protein * 4 - fat * 9) / 4);
    }
    carbs = Math.max(0, carbs);
  }

  const finalKcal = protein * 4 + carbs * 4 + fat * 9;
  const realDelta = finalKcal - tdee;
  const expectedKgPerWeek = (realDelta * 7) / KCAL_PER_KG;

  const targets: DailyTargets = {
    kcal: Math.round(finalKcal),
    protein,
    carbs,
    fat,
    fiber: round((finalKcal / 1000) * 14),
    waterMl: round(35 * input.weightKg, 50),
  };

  return {
    bmr: Math.round(bmr),
    activityFactor: Math.round(factor * 1000) / 1000,
    tdee: Math.round(tdee),
    kcalDelta: Math.round(realDelta),
    pacePct,
    expectedKgPerWeek: Math.round(expectedKgPerWeek * 100) / 100,
    targets,
    proteinPerKg,
    referenceWeightKg: Math.round(referenceWeightKg * 10) / 10,
    floor: { minKcal, applied: floorApplied },
    notes,
  };
}

/**
 * Aplica uma correção de calorias (ex.: o que os ajustes semanais aprenderam sobre o gasto real).
 * Mexe só no carboidrato e nunca passa do piso de segurança.
 */
export function withKcalCorrection(result: TargetsResult, deltaKcal: number): DailyTargets {
  const t = result.targets;
  if (!deltaKcal) return t;
  const kcal = Math.max(result.floor.minKcal, t.kcal + deltaKcal);
  const carbs = Math.max(0, round((kcal - t.protein * 4 - t.fat * 9) / 4));
  return { ...t, carbs, kcal: t.protein * 4 + carbs * 4 + t.fat * 9 };
}

/** Recalcula carboidrato e calorias quando o usuário edita metas manualmente. */
export function balanceManualTargets(
  t: { kcal: number; protein: number; fat: number },
): Macros {
  const carbs = Math.max(0, round((t.kcal - t.protein * 4 - t.fat * 9) / 4));
  return { kcal: t.protein * 4 + carbs * 4 + t.fat * 9, protein: t.protein, carbs, fat: t.fat };
}

/**
 * Dia de treino e de descanso (opcional): mais carboidrato nos dias de treino,
 * mantendo o mesmo total semanal. Proteína e gordura não mudam.
 */
export function splitTrainingRest(
  base: Macros,
  trainingDays: number,
  enabled: boolean,
): { training: Macros; rest: Macros } {
  const d = Math.round(trainingDays);
  if (!enabled || d <= 0 || d >= 7) return { training: { ...base }, rest: { ...base } };
  const deltaCarbs = round((base.kcal * 0.1) / 4);
  const restCut = Math.min(round((deltaCarbs * d) / (7 - d)), round(base.carbs * 0.5));
  const trainingAdd = round((restCut * (7 - d)) / d);
  const mk = (carbs: number): Macros => ({
    protein: base.protein,
    fat: base.fat,
    carbs,
    kcal: base.protein * 4 + carbs * 4 + base.fat * 9,
  });
  return { training: mk(base.carbs + trainingAdd), rest: mk(base.carbs - restCut) };
}

export const GOAL_LABEL: Record<Goal, string> = {
  lose: 'Perder gordura',
  gain: 'Ganhar massa',
  maintain: 'Manter o peso',
  recomp: 'Recomposição (trocar gordura por músculo)',
};
