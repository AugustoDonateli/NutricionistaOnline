import { describe, expect, it } from 'vitest';
import { addDays } from '../dates';
import { computeTargets } from '../nutrition/targets';
import { rng } from '../random';
import type { DayIntake, WeighIn } from './progress';
import { estimateExpenditure, trendSeries, weeklyCheckin, weeklyRate } from './progress';

describe('peso de tendência', () => {
  it('suaviza oscilações diárias', () => {
    const r = rng('ruido');
    const data: WeighIn[] = Array.from({ length: 28 }, (_, i) => ({
      date: addDays('2026-11-01', i),
      kg: 80 - i * 0.07 + (r() - 0.5) * 1.6,
    }));
    const t = trendSeries(data);
    const rawSwing = Math.max(...data.slice(14).map((d) => d.kg)) - Math.min(...data.slice(14).map((d) => d.kg));
    const trendSwing = Math.max(...t.slice(14).map((d) => d.trend)) - Math.min(...t.slice(14).map((d) => d.trend));
    expect(trendSwing).toBeLessThan(rawSwing);
    const rate = weeklyRate(t)!;
    expect(rate).toBeLessThan(0);
    expect(rate).toBeGreaterThan(-1);
  });

  it('lida com dias sem pesagem', () => {
    const t = trendSeries([
      { date: '2026-11-01', kg: 80 },
      { date: '2026-11-08', kg: 79 },
    ]);
    // após 7 dias sem pesar, a tendência se move mais do que após 1 dia
    expect(t[1].trend).toBeLessThan(79.6);
  });
});

/** Simula uma pessoa real: gasto verdadeiro diferente da fórmula, oscilação de água e registro imperfeito. */
function simulate(opts: { trueTdee: number; startKg: number; weeks: number; goal: 'lose' | 'gain' | 'maintain'; startKcal: number; formulaTdee: number; pacePct: number; seed: string }) {
  const r = rng(opts.seed);
  let fat = opts.startKg;
  let kcal = opts.startKcal;
  let target = { kcal, protein: 150, carbs: 0, fat: 60 };
  target.carbs = Math.round((kcal - 150 * 4 - 60 * 9) / 4);
  const weighIns: WeighIn[] = [];
  const intake: DayIntake[] = [];
  const start = '2026-01-05';
  let lastCheck = 0;
  const history: number[] = [];
  for (let d = 0; d < opts.weeks * 7; d++) {
    const date = addDays(start, d);
    const eaten = kcal + (r() - 0.5) * 300;
    fat += (eaten - opts.trueTdee) / 7700;
    weighIns.push({ date, kg: fat + (r() - 0.5) * 1.4 });
    intake.push({ date, kcal: eaten, complete: r() > 0.15 });
    if (d > 0 && d % 7 === 6) {
      const trend = trendSeries(weighIns);
      const exp = estimateExpenditure({ trend, intake, formulaTdee: opts.formulaTdee });
      const s = weeklyCheckin({
        goal: opts.goal,
        pacePct: opts.pacePct,
        sex: 'male',
        bmr: 1700,
        trendKg: trend[trend.length - 1].trend,
        weeklyRateKg: weeklyRate(trend),
        current: target,
        expenditure: exp,
        loggedDaysLast7: intake.slice(-7).filter((i) => i.complete).length,
        weeksOnPlan: (d - lastCheck + 1) / 7 + (history.length ? 2 : 0),
      });
      if (s.action === 'increase' || s.action === 'decrease') {
        target = s.newTargets;
        kcal = target.kcal;
      }
      history.push(kcal);
    }
  }
  return { finalKg: fat, history, kcal };
}

describe('ajuste semanal (simulação de 12 semanas)', () => {
  it('corrige uma fórmula que superestimou o gasto (perda)', () => {
    // fórmula achou 2.700, mas o gasto real é 2.350: a pessoa não perderia peso
    const res = simulate({ trueTdee: 2350, formulaTdee: 2700, startKg: 85, weeks: 12, goal: 'lose', startKcal: 2275, pacePct: 0.5, seed: 'a' });
    expect(res.kcal).toBeLessThan(2275);
    // termina perto do ponto em que perde ~0,4 kg/semana
    expect(res.kcal).toBeGreaterThan(1750);
    expect(res.finalKg).toBeLessThan(84.5);
  });

  it('corrige uma fórmula que subestimou o gasto (ganho)', () => {
    const res = simulate({ trueTdee: 3100, formulaTdee: 2700, startKg: 70, weeks: 12, goal: 'gain', startKcal: 3000, pacePct: 0.35, seed: 'b' });
    expect(res.kcal).toBeGreaterThan(3000);
    expect(res.finalKg).toBeGreaterThan(70.3);
  });

  it('não mexe quando está no ritmo certo', () => {
    const res = simulate({ trueTdee: 2500, formulaTdee: 2500, startKg: 75, weeks: 8, goal: 'maintain', startKcal: 2500, pacePct: 0, seed: 'c' });
    const changes = res.history.filter((v, i) => i > 0 && v !== res.history[i - 1]).length;
    expect(changes).toBeLessThanOrEqual(2);
    expect(Math.abs(res.kcal - 2500)).toBeLessThanOrEqual(300);
  });

  it('espera quando há poucos registros', () => {
    const s = weeklyCheckin({
      goal: 'lose', pacePct: 0.5, sex: 'female', bmr: 1400, trendKg: 70, weeklyRateKg: 0,
      current: { kcal: 1800, protein: 140, carbs: 180, fat: 55 },
      expenditure: { tdee: 2100, method: 'formula', dataWeight: 0, loggedDays: 2, avgIntake: null },
      loggedDaysLast7: 2, weeksOnPlan: 4,
    });
    expect(s.action).toBe('wait');
  });

  it('nunca desce abaixo do piso de segurança', () => {
    const s = weeklyCheckin({
      goal: 'lose', pacePct: 1, sex: 'female', bmr: 1300, trendKg: 60, weeklyRateKg: 0.1,
      current: { kcal: 1250, protein: 120, carbs: 110, fat: 40 },
      expenditure: { tdee: 1400, method: 'data', dataWeight: 1, loggedDays: 21, avgIntake: 1250 },
      loggedDaysLast7: 7, weeksOnPlan: 4,
    });
    expect(s.newTargets.kcal).toBeGreaterThanOrEqual(1250);
  });

  it('perda rápida demais gera aumento', () => {
    const t = computeTargets({ sex: 'male', age: 30, heightCm: 180, weightKg: 90, goal: 'lose', experience: 'intermediate', routine: 'light', trainingDays: 4 });
    const s = weeklyCheckin({
      goal: 'lose', pacePct: 0.5, sex: 'male', bmr: t.bmr, trendKg: 90, weeklyRateKg: -1.3,
      current: t.targets,
      expenditure: { tdee: t.targets.kcal + 1200, method: 'data', dataWeight: 1, loggedDays: 21, avgIntake: t.targets.kcal },
      loggedDaysLast7: 6, weeksOnPlan: 3,
    });
    expect(s.action).toBe('increase');
    expect(s.message).toMatch(/aumentar/);
  });
});
