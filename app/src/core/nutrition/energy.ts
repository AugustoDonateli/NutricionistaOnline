import type { Routine, Sex } from '../types';

/**
 * Metabolismo basal pela equação de Mifflin-St Jeor (1990).
 * Foi a equação mais precisa em adultos saudáveis numa revisão sistemática
 * (Frankenfield et al., 2005), embora possa errar no nível individual.
 */
export function bmrMifflin(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'male' ? base + 5 : base - 161;
}

/** Fator de atividade da rotina, sem contar os treinos. */
export const ROUTINE_BASE: Record<Routine, number> = {
  sedentary: 1.2, // trabalho sentado, pouca caminhada
  light: 1.3, // em pé parte do dia, caminha um pouco
  active: 1.4, // trabalho em pé ou andando a maior parte do dia
  very_active: 1.5, // trabalho braçal
};

export const ROUTINE_LABEL: Record<Routine, string> = {
  sedentary: 'Sentado a maior parte do dia',
  light: 'Em pé parte do dia',
  active: 'Em pé ou andando quase o dia todo',
  very_active: 'Trabalho físico pesado',
};

/** Acréscimo no fator por sessão semanal de musculação (~60 min). */
export const PER_TRAINING_DAY = 0.03;
/** Acréscimo no fator por minuto semanal de cardio moderado. */
export const PER_CARDIO_MINUTE = 0.0005;

export const ACTIVITY_MIN = 1.2;
export const ACTIVITY_MAX = 1.9;

export function activityFactor(routine: Routine, trainingDays: number, cardioMinutesWeek = 0): number {
  const days = Math.max(0, Math.min(7, Math.round(trainingDays)));
  const cardio = Math.max(0, Math.min(600, cardioMinutesWeek));
  const f = ROUTINE_BASE[routine] + PER_TRAINING_DAY * days + PER_CARDIO_MINUTE * cardio;
  return clamp(f, ACTIVITY_MIN, ACTIVITY_MAX);
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function weightAtBmi(targetBmi: number, heightCm: number): number {
  const m = heightCm / 100;
  return targetBmi * m * m;
}

/** Regra prática: ~7.700 kcal por kg de variação de peso corporal. */
export const KCAL_PER_KG = 7700;

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function round(v: number, step = 1): number {
  return Math.round(v / step) * step;
}
