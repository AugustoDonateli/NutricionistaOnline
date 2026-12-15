/**
 * Tipos de domínio compartilhados pelo motor de regras.
 * Este módulo e todo o diretório `core/` são código puro: sem React, sem rede,
 * sem armazenamento. Tudo aqui é testado automaticamente.
 */

export type Sex = 'male' | 'female';

/** Objetivo escolhido pela própria pessoa. */
export type Goal = 'lose' | 'gain' | 'maintain' | 'recomp';

export type Experience = 'beginner' | 'intermediate' | 'advanced';

/** Nível de atividade fora da academia (trabalho, deslocamento, rotina). */
export type Routine = 'sedentary' | 'light' | 'active' | 'very_active';

export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MacrosWithFiber extends Macros {
  fiber: number;
}

export const ZERO_MACROS: MacrosWithFiber = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

/** Refeições do dia, na ordem em que acontecem. */
export type MealSlot =
  | 'cafe'
  | 'lanche_manha'
  | 'almoco'
  | 'lanche_tarde'
  | 'jantar'
  | 'ceia';

export const MEAL_SLOTS: MealSlot[] = [
  'cafe',
  'lanche_manha',
  'almoco',
  'lanche_tarde',
  'jantar',
  'ceia',
];

export const MEAL_LABEL: Record<MealSlot, string> = {
  cafe: 'Café da manhã',
  lanche_manha: 'Lanche da manhã',
  almoco: 'Almoço',
  lanche_tarde: 'Lanche da tarde',
  jantar: 'Jantar',
  ceia: 'Ceia',
};

/** Horário típico de cada refeição (minutos desde 00:00), usado para marcar pré e pós-treino. */
export const MEAL_DEFAULT_TIME: Record<MealSlot, number> = {
  cafe: 7 * 60 + 30,
  lanche_manha: 10 * 60,
  almoco: 12 * 60 + 30,
  lanche_tarde: 16 * 60,
  jantar: 19 * 60 + 30,
  ceia: 22 * 60,
};

export type DietStyle = 'omnivore' | 'pescatarian' | 'vegetarian' | 'vegan';

export type Restriction = 'lactose' | 'gluten';

export type BudgetLevel = 'economico' | 'moderado' | 'livre';

export type TrainingTime = 'manha' | 'tarde' | 'noite' | 'variado';

/** Perfil usado pelo motor. Espelha a tabela `profiles` (campos relevantes). */
export interface EngineProfile {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  /** Ritmo desejado em % do peso por semana (perda ou ganho). Opcional: o motor escolhe um padrão. */
  pacePct?: number;
  experience: Experience;
  routine: Routine;
  trainingDays: number;
  trainingTime: TrainingTime;
  cardioMinutesWeek?: number;
  mealsPerDay: number;
  dietStyle: DietStyle;
  restrictions: Restriction[];
  /** Ids de alimentos que a pessoa não come. */
  dislikes: string[];
  /** Ids de alimentos favoritos (ganham prioridade nas sugestões). */
  likes: string[];
  budget: BudgetLevel;
  /** Usa suplementos alimentares (whey etc.) nas sugestões? Só alimentos; nunca doses. */
  useSupplements: boolean;
}
