import { describe, expect, it } from 'vitest';
import { screen } from './screening';
import type { ScreeningAnswers } from './screening';

const healthy: ScreeningAnswers = {
  age: 27,
  sex: 'female',
  heightCm: 165,
  weightKg: 63,
  goal: 'lose',
  pregnantOrLactating: false,
  conditions: [],
  eatingDisorderHistory: false,
  compensatoryBehaviors: false,
  lossOfControl: false,
  weightLossMedication: false,
  bariatricSurgery: false,
  medicalDiet: false,
};

describe('triagem', () => {
  it('libera adulto saudável', () => {
    expect(screen(healthy).status).toBe('ok');
  });
  it.each([
    ['menor de idade', { age: 17 }],
    ['60 anos ou mais', { age: 60 }],
    ['gestante ou lactante', { pregnantOrLactating: true }],
    ['diabetes', { conditions: ['diabetes'] }],
    ['doença renal', { conditions: ['renal'] }],
    ['transtorno alimentar', { eatingDisorderHistory: true }],
    ['comportamento compensatório', { compensatoryBehaviors: true }],
    ['medicação para emagrecer', { weightLossMedication: true }],
    ['bariátrica', { bariatricSurgery: true }],
    ['IMC baixo querendo perder', { weightKg: 48 }],
  ] as [string, Partial<ScreeningAnswers>][])('bloqueia: %s', (_name, patch) => {
    const r = screen({ ...healthy, ...patch });
    expect(r.status).toBe('blocked');
    expect(r.reasons[0].message.length).toBeGreaterThan(20);
  });
  it('IMC baixo querendo ganhar massa é liberado', () => {
    expect(screen({ ...healthy, weightKg: 48, goal: 'gain' }).status).toBe('ok');
  });
  it('perda de controle gera atenção, sem bloquear', () => {
    expect(screen({ ...healthy, lossOfControl: true }).status).toBe('caution');
  });
  it('homem não é bloqueado pela pergunta de gestação', () => {
    expect(screen({ ...healthy, sex: 'male', pregnantOrLactating: true }).status).toBe('ok');
  });
});
