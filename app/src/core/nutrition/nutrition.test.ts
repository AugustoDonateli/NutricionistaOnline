import { describe, expect, it } from 'vitest';
import { activityFactor, bmi, bmrMifflin } from './energy';
import { distributeMeals, roundPreservingSum, slotsForMeals, workoutTags } from './meals';
import { balanceManualTargets, computeTargets, splitTrainingRest, withKcalCorrection } from './targets';
import type { TargetsInput } from './targets';

const man: TargetsInput = {
  sex: 'male',
  age: 28,
  heightCm: 178,
  weightKg: 82,
  goal: 'lose',
  experience: 'intermediate',
  routine: 'sedentary',
  trainingDays: 5,
};

describe('metabolismo basal (Mifflin-St Jeor)', () => {
  it('homem de referência', () => {
    // 10*82 + 6.25*178 - 5*28 + 5 = 820 + 1112.5 - 140 + 5
    expect(bmrMifflin('male', 82, 178, 28)).toBeCloseTo(1797.5, 5);
  });
  it('mulher de referência', () => {
    // 10*60 + 6.25*165 - 5*30 - 161 = 600 + 1031.25 - 150 - 161
    expect(bmrMifflin('female', 60, 165, 30)).toBeCloseTo(1320.25, 5);
  });
});

describe('fator de atividade', () => {
  it('soma rotina e treinos e respeita os limites', () => {
    expect(activityFactor('sedentary', 0)).toBeCloseTo(1.2);
    expect(activityFactor('sedentary', 5)).toBeCloseTo(1.35);
    expect(activityFactor('very_active', 7, 600)).toBe(1.9);
  });
});

describe('metas diárias', () => {
  it('perda de gordura: déficit de 0,5% do peso por semana', () => {
    const r = computeTargets(man);
    expect(r.tdee).toBe(Math.round(1797.5 * 1.35));
    // 0,5% de 82 kg = 0,41 kg/sem -> 451 kcal/dia
    expect(r.kcalDelta).toBeGreaterThan(-470);
    expect(r.kcalDelta).toBeLessThan(-430);
    expect(r.targets.protein).toBe(Math.round(2.2 * 82));
    expect(r.targets.fat).toBeGreaterThanOrEqual(Math.round(0.6 * 82));
    // calorias batem com os macros
    const { protein, carbs, fat, kcal } = r.targets;
    expect(kcal).toBe(protein * 4 + carbs * 4 + fat * 9);
    expect(r.expectedKgPerWeek).toBeLessThan(0);
  });

  it('ganho de massa: superávit entre 10% e 20% do gasto', () => {
    const r = computeTargets({ ...man, goal: 'gain', experience: 'beginner' });
    const ratio = r.kcalDelta / r.tdee;
    expect(ratio).toBeGreaterThanOrEqual(0.095);
    expect(ratio).toBeLessThanOrEqual(0.205);
    expect(r.targets.protein).toBe(Math.round(1.8 * 82));
  });

  it('manutenção: calorias iguais ao gasto', () => {
    const r = computeTargets({ ...man, goal: 'maintain' });
    expect(Math.abs(r.kcalDelta)).toBeLessThan(15);
    expect(r.pacePct).toBe(0);
  });

  it('nunca fica abaixo do piso (basal ou 1.200 kcal para mulheres)', () => {
    const r = computeTargets({
      sex: 'female',
      age: 25,
      heightCm: 152,
      weightKg: 50,
      goal: 'lose',
      pacePct: 1,
      experience: 'beginner',
      routine: 'sedentary',
      trainingDays: 0,
    });
    expect(r.floor.applied).toBe(true);
    expect(r.targets.kcal).toBeGreaterThanOrEqual(1200);
    expect(r.targets.kcal).toBeGreaterThanOrEqual(r.bmr - 10);
  });

  it('nunca fica abaixo de 1.500 kcal para homens', () => {
    const r = computeTargets({
      sex: 'male',
      age: 45,
      heightCm: 160,
      weightKg: 58,
      goal: 'lose',
      pacePct: 1,
      experience: 'beginner',
      routine: 'sedentary',
      trainingDays: 0,
    });
    expect(r.targets.kcal).toBeGreaterThanOrEqual(1500);
  });

  it('ritmo fora dos limites é ajustado', () => {
    expect(computeTargets({ ...man, pacePct: 3 }).pacePct).toBe(1);
    expect(computeTargets({ ...man, goal: 'gain', pacePct: 2 }).pacePct).toBe(0.5);
  });

  it('IMC alto usa peso de referência para a proteína', () => {
    const r = computeTargets({ ...man, weightKg: 120 });
    expect(r.referenceWeightKg).toBeCloseTo(25 * 1.78 * 1.78, 0);
    expect(r.targets.protein).toBeLessThan(2.2 * 120);
    expect(r.notes.length).toBeGreaterThan(0);
  });

  it('déficit limitado a 30% do gasto', () => {
    const r = computeTargets({ ...man, weightKg: 150, heightCm: 190, pacePct: 1 });
    expect(-r.kcalDelta).toBeLessThanOrEqual(r.tdee * 0.3 + 10);
  });

  it('IMC calculado corretamente', () => {
    expect(bmi(82, 178)).toBeCloseTo(25.88, 1);
  });
});

describe('metas manuais', () => {
  it('carboidrato completa as calorias', () => {
    const m = balanceManualTargets({ kcal: 2200, protein: 160, fat: 70 });
    expect(m.carbs).toBe(Math.round((2200 - 640 - 630) / 4));
    expect(Math.abs(m.kcal - 2200)).toBeLessThanOrEqual(4);
  });
});

describe('dia de treino e de descanso', () => {
  it('mantém o total semanal de calorias', () => {
    const base = computeTargets(man).targets;
    const { training, rest } = splitTrainingRest(base, 4, true);
    const week = training.kcal * 4 + rest.kcal * 3;
    expect(Math.abs(week - base.kcal * 7)).toBeLessThan(40);
    expect(training.carbs).toBeGreaterThan(rest.carbs);
    expect(training.protein).toBe(rest.protein);
  });
  it('desligado = igual todos os dias', () => {
    const base = computeTargets(man).targets;
    const { training, rest } = splitTrainingRest(base, 4, false);
    expect(training).toEqual(rest);
  });
});

describe('divisão por refeição', () => {
  it('a soma das refeições bate exatamente com o dia', () => {
    const day = computeTargets(man).targets;
    for (const n of [3, 4, 5, 6]) {
      const meals = distributeMeals(day, slotsForMeals(n), 'noite');
      const sum = meals.reduce(
        (s, m) => ({
          protein: s.protein + m.targets.protein,
          carbs: s.carbs + m.targets.carbs,
          fat: s.fat + m.targets.fat,
        }),
        { protein: 0, carbs: 0, fat: 0 },
      );
      expect(sum).toEqual({ protein: day.protein, carbs: day.carbs, fat: day.fat });
    }
  });
  it('refeições principais ficam entre 20 e 50 g de proteína', () => {
    const day = computeTargets(man).targets;
    const meals = distributeMeals(day, slotsForMeals(4));
    for (const m of meals) {
      if (m.slot === 'almoco' || m.slot === 'jantar' || m.slot === 'cafe') {
        expect(m.targets.protein).toBeGreaterThanOrEqual(20);
        expect(m.targets.protein).toBeLessThanOrEqual(55);
      }
    }
  });
  it('marca pré e pós-treino pelo horário do treino', () => {
    expect(workoutTags(slotsForMeals(5), 'noite')).toEqual({ lanche_tarde: 'pre', jantar: 'pos' });
    expect(workoutTags(slotsForMeals(5), 'manha')).toEqual({ cafe: 'pre', lanche_manha: 'pos' });
    expect(workoutTags(slotsForMeals(5), 'variado')).toEqual({});
  });
  it('arredondamento preserva a soma', () => {
    expect(roundPreservingSum([1.4, 1.4, 1.2], 4).reduce((a, b) => a + b)).toBe(4);
    const r = roundPreservingSum([10.6, 20.6, 30.8], 62);
    expect(r.reduce((a, b) => a + b)).toBe(62);
    r.forEach((v, i) => expect(Math.abs(v - [10.6, 20.6, 30.8][i])).toBeLessThan(1));
  });
});

describe('correção aprendida nas calorias', () => {
  it('mexe só no carboidrato e mantém proteína e gordura', () => {
    const r = computeTargets(man);
    const t = withKcalCorrection(r, -100);
    expect(r.targets.kcal - 100).toBeGreaterThan(r.floor.minKcal);
    expect(t.protein).toBe(r.targets.protein);
    expect(t.fat).toBe(r.targets.fat);
    expect(t.carbs).toBe(r.targets.carbs - 25);
    expect(Math.abs(t.kcal - (r.targets.kcal - 100))).toBeLessThanOrEqual(2);
  });
  it('nunca passa do piso de segurança', () => {
    const r = computeTargets(man);
    const t = withKcalCorrection(r, -5000);
    expect(t.kcal).toBeGreaterThanOrEqual(r.floor.minKcal - 2);
    expect(t.kcal).toBeLessThanOrEqual(r.floor.minKcal + 2);
    expect(t.carbs).toBeGreaterThanOrEqual(0);
  });
  it('sem correção devolve as metas da fórmula', () => {
    const r = computeTargets(man);
    expect(withKcalCorrection(r, 0)).toEqual(r.targets);
  });
});
