import { describe, expect, it } from 'vitest';
import { baseCatalog, defaultPrice } from '@/data/catalog';
import { computeTargets } from '../nutrition/targets';
import { distributeMeals, slotsForMeals } from '../nutrition/meals';
import type { ComposeContext } from './compose';
import { composeMeal, setPortion, solvePlate, swapOptions, TEMPLATES } from './compose';
import { solvePortions } from './solver';
import { householdMeasure, isAllowed, slotKind } from '../food';

const food = (id: string) => {
  const f = baseCatalog.get(id);
  if (!f) throw new Error(id);
  return f;
};

const ctx = (over: Partial<ComposeContext> = {}): ComposeContext => ({
  catalog: baseCatalog,
  filter: { dietStyle: 'omnivore', restrictions: [], dislikes: [], useSupplements: true },
  likes: [],
  budget: 'moderado',
  pantry: new Map(),
  price: defaultPrice,
  recent: new Map(),
  seed: 'teste',
  ...over,
});

describe('calculador de porções', () => {
  it('bate a meta de um almoço clássico', () => {
    const target = { kcal: 650, protein: 45, carbs: 75, fat: 18 };
    const r = solvePortions(
      ['arroz-branco', 'feijao-carioca', 'frango-grelhado', 'alface', 'tomate', 'azeite'].map((id) => ({ food: food(id) })),
      target,
    );
    expect(Math.abs(r.totals.kcal - target.kcal) / target.kcal).toBeLessThan(0.06);
    expect(Math.abs(r.totals.protein - target.protein)).toBeLessThan(5);
    expect(['great', 'good']).toContain(r.fit);
    // arredondado para o passo de cada alimento
    expect(r.grams[0] % food('arroz-branco').step).toBe(0);
  });

  it('respeita itens travados', () => {
    const target = { kcal: 600, protein: 40, carbs: 70, fat: 15 };
    const r = solvePortions(
      [
        { food: food('arroz-branco'), locked: true, grams: 200 },
        { food: food('frango-grelhado') },
        { food: food('brocolis') },
      ],
      target,
    );
    expect(r.grams[0]).toBe(200);
  });

  it('ovos são arredondados para unidades inteiras', () => {
    const r = solvePortions([{ food: food('pao-frances') }, { food: food('ovo-cozido') }], { kcal: 400, protein: 25, carbs: 40, fat: 14 });
    expect(r.grams[1] % 50).toBe(0);
    expect(r.grams[0] % 25).toBe(0);
  });

  it('nunca passa dos limites de porção', () => {
    const r = solvePortions([{ food: food('azeite') }, { food: food('alface') }], { kcal: 3000, protein: 200, carbs: 300, fat: 100 });
    expect(r.grams[0]).toBeLessThanOrEqual(food('azeite').portion[2]);
    expect(r.fit).toBe('poor');
  });
});

describe('montagem de refeições', () => {
  const t = computeTargets({
    sex: 'male', age: 28, heightCm: 178, weightKg: 82, goal: 'lose', experience: 'intermediate', routine: 'sedentary', trainingDays: 5,
  }).targets;
  const meals = distributeMeals(t, slotsForMeals(5), 'noite');

  it('gera todas as refeições do dia batendo as metas', () => {
    for (const m of meals) {
      const plate = composeMeal({ kind: slotKind(m.slot), targets: m.targets, tag: m.tag }, ctx({ seed: `dia|${m.slot}` }));
      expect(plate, m.slot).not.toBeNull();
      expect(['great', 'good', 'fair'], `${m.slot}: ${JSON.stringify(plate!.totals)} vs ${JSON.stringify(m.targets)}`).toContain(plate!.fit);
    }
  });

  it('a mesma semente gera o mesmo prato', () => {
    const a = composeMeal({ kind: 'almoco', targets: meals[2].targets }, ctx());
    const b = composeMeal({ kind: 'almoco', targets: meals[2].targets }, ctx());
    expect(a).toEqual(b);
  });

  it('a maioria dos almoços (200 sementes) fica perto da meta', () => {
    let good = 0;
    for (let i = 0; i < 200; i++) {
      const p = composeMeal({ kind: 'almoco', targets: meals[2].targets }, ctx({ seed: `s${i}` }))!;
      if (p.fit === 'great' || p.fit === 'good') good++;
    }
    expect(good).toBeGreaterThanOrEqual(190);
  });

  it('respeita dieta vegana e restrições', () => {
    const c = ctx({ filter: { dietStyle: 'vegan', restrictions: ['gluten'], dislikes: [], useSupplements: false } });
    for (const m of meals) {
      for (let i = 0; i < 20; i++) {
        const p = composeMeal({ kind: slotKind(m.slot), targets: m.targets }, { ...c, seed: `v${i}` });
        if (!p) continue;
        for (const it of p.items) {
          const f = food(it.foodId);
          expect(isAllowed(f, c.filter), f.id).toBe(true);
        }
      }
    }
  });

  it('não usa o que a pessoa não come', () => {
    const c = ctx({ filter: { dietStyle: 'omnivore', restrictions: [], dislikes: ['feijao-carioca', 'arroz-branco'], useSupplements: true } });
    for (let i = 0; i < 50; i++) {
      const p = composeMeal({ kind: 'almoco', targets: meals[2].targets }, { ...c, seed: `d${i}` })!;
      expect(p.items.map((x) => x.foodId)).not.toContain('feijao-carioca');
      expect(p.items.map((x) => x.foodId)).not.toContain('arroz-branco');
    }
  });

  it('prefere o que está na despensa', () => {
    const pantry = new Map([['tilapia', 2000]]);
    let withTilapia = 0;
    let without = 0;
    for (let i = 0; i < 100; i++) {
      const tg = meals[2].targets;
      if (composeMeal({ kind: 'almoco', targets: tg }, ctx({ pantry, seed: `p${i}` }))!.items.some((x) => x.foodId === 'tilapia')) withTilapia++;
      if (composeMeal({ kind: 'almoco', targets: tg }, ctx({ seed: `p${i}` }))!.items.some((x) => x.foodId === 'tilapia')) without++;
    }
    expect(withTilapia).toBeGreaterThan(without);
  });

  it('trocar mantém o prato na meta', () => {
    const p = composeMeal({ kind: 'almoco', targets: meals[2].targets }, ctx())!;
    const idx = p.items.findIndex((i) => i.slotKey === 'proteina');
    const opts = swapOptions(p, idx, 'almoco', ctx());
    expect(opts.length).toBeGreaterThan(3);
    for (const o of opts.slice(0, 4)) {
      expect(['great', 'good', 'fair']).toContain(o.fit);
      expect(o.items[idx].foodId).not.toBe(p.items[idx].foodId);
    }
  });

  it('ajustar a porção recalcula o resto', () => {
    const p = composeMeal({ kind: 'almoco', targets: meals[2].targets }, ctx())!;
    const idx = p.items.findIndex((i) => i.slotKey === 'base');
    const bigger = setPortion(p, idx, p.items[idx].grams + 100, ctx());
    expect(bigger.items[idx].grams).toBe(p.items[idx].grams + 100);
    expect(bigger.items[idx].locked).toBe(true);
    expect(Math.abs(bigger.totals.kcal - p.targets.kcal) / p.targets.kcal).toBeLessThan(0.2);
  });

  it('todos os modelos usam ids que existem no banco', () => {
    for (const t of TEMPLATES) for (const s of t.slots) for (const id of s.ids ?? []) expect(baseCatalog.get(id), `${t.id}:${id}`).toBeTruthy();
  });

  it('custo do prato é calculado', () => {
    const p = solvePlate('pf', 'prato', [{ foodId: 'arroz-branco', grams: 150, slotKey: 'base' }, { foodId: 'frango-grelhado', grams: 120, slotKey: 'proteina' }], meals[2].targets, ctx());
    expect(p.cost).toBeGreaterThan(1);
    expect(p.cost).toBeLessThan(15);
  });
});

describe('medidas caseiras', () => {
  it('converte gramas em medidas', () => {
    expect(householdMeasure(food('arroz-branco'), 90)?.text).toBe('2 colheres de servir');
    expect(householdMeasure(food('ovo-cozido'), 100)?.text).toBe('2 unidades');
    expect(householdMeasure(food('pao-frances'), 25)?.text).toBe('½ unidade');
    expect(householdMeasure(food('feijao-carioca'), 140)?.text).toBe('1 concha cheia');
  });
});
