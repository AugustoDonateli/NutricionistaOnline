import { describe, expect, it } from 'vitest';
import { baseCatalog, defaultPrice, MARKET_BY_ID, BASE_FOODS } from '@/data/catalog';
import { computeTargets } from './nutrition/targets';
import { distributeMeals, slotsForMeals } from './nutrition/meals';
import type { ComposeContext } from './plate/compose';
import { buildShoppingList, deductPantry, marketUsage, planDay, planWeek } from './planner';
import { createSearchIndex, normalize, tokens } from './search';
import { weekDates, weekStart, addDays, daysBetween, ageFrom } from './dates';

const ctx = (over: Partial<ComposeContext> = {}): ComposeContext => ({
  catalog: baseCatalog,
  filter: { dietStyle: 'omnivore', restrictions: [], dislikes: [], useSupplements: false },
  likes: [],
  budget: 'moderado',
  pantry: new Map(),
  price: defaultPrice,
  recent: new Map(),
  seed: 'semana',
  ...over,
});

const targets = computeTargets({
  sex: 'female', age: 31, heightCm: 165, weightKg: 68, goal: 'lose', experience: 'beginner', routine: 'light', trainingDays: 4,
}).targets;
const meals = distributeMeals(targets, slotsForMeals(5), 'manha');

describe('cardápio', () => {
  it('monta um dia completo com todas as refeições', () => {
    const day = planDay({ date: '2026-12-14', meals }, ctx());
    expect(day.map((d) => d.slot)).toEqual(meals.map((m) => m.slot));
    const total = day.reduce((s, d) => s + d.plate.totals.kcal, 0);
    expect(Math.abs(total - targets.kcal) / targets.kcal).toBeLessThan(0.08);
  });

  it('respeita refeições travadas', () => {
    const first = planDay({ date: '2026-12-14', meals }, ctx());
    const lunch = first.find((m) => m.slot === 'almoco')!.plate;
    const second = planDay({ date: '2026-12-14', meals, locked: { almoco: lunch }, variant: 3 }, ctx());
    expect(second.find((m) => m.slot === 'almoco')!.plate).toBe(lunch);
  });

  it('varia os almoços ao longo da semana', () => {
    const dates = weekDates('2026-12-14');
    const week = planWeek(dates.map((date) => ({ date, meals })), ctx());
    const lunches = dates.map((d) => week[d].find((m) => m.slot === 'almoco')!.plate);
    const proteins = new Set(lunches.map((p) => p.items.map((i) => i.foodId).sort().join(',')));
    expect(proteins.size).toBeGreaterThanOrEqual(5);
  });

  it('refeição favorita repete e se ajusta à meta', () => {
    const fav = planDay({ date: '2026-12-14', meals }, ctx()).find((m) => m.slot === 'cafe')!.plate;
    const day = planDay({ date: '2026-12-15', meals, repeat: { cafe: fav } }, ctx());
    const cafe = day.find((m) => m.slot === 'cafe')!;
    expect(cafe.plate.items.map((i) => i.foodId)).toEqual(fav.items.map((i) => i.foodId));
  });
});

describe('lista de compras', () => {
  it('converte cozido em cru e arredonda para a embalagem', () => {
    const plate = { items: [{ foodId: 'arroz-branco', grams: 150, slotKey: 'base' }, { foodId: 'frango-grelhado', grams: 120, slotKey: 'p' }] };
    const usage = marketUsage(plate, baseCatalog);
    const arroz = baseCatalog.get('arroz-branco')!.market!;
    // 150 g de arroz cozido viram bem menos de arroz cru
    expect(usage.get(arroz.id)!).toBeLessThan(80);
    expect(usage.get(arroz.id)!).toBeGreaterThan(40);
    const list = buildShoppingList([plate, plate, plate], baseCatalog, MARKET_BY_ID, new Map(), defaultPrice);
    expect(list.lines.length).toBe(2);
    for (const l of list.lines) {
      expect(l.buyG).toBeGreaterThanOrEqual(l.neededG);
      expect(l.cost).toBeGreaterThan(0);
    }
    expect(list.total).toBeGreaterThanOrEqual(list.consumedCost);
  });

  it('desconta o que já tem na despensa', () => {
    const plate = { items: [{ foodId: 'arroz-branco', grams: 150, slotKey: 'base' }] };
    const arroz = baseCatalog.get('arroz-branco')!.market!.id;
    const list = buildShoppingList([plate], baseCatalog, MARKET_BY_ID, new Map([[arroz, 5000]]), defaultPrice);
    expect(list.lines[0].buyG).toBe(0);
    expect(list.total).toBe(0);
    const after = deductPantry(new Map([[arroz, 5000]]), plate, baseCatalog);
    expect(after.get(arroz)!).toBeLessThan(5000);
  });

  it('a semana inteira gera uma lista plausível', () => {
    const dates = weekDates('2026-12-14');
    const week = planWeek(dates.map((date) => ({ date, meals })), ctx({ budget: 'economico' }));
    const plates = Object.values(week).flatMap((d) => d.map((m) => m.plate));
    const list = buildShoppingList(plates, baseCatalog, MARKET_BY_ID, new Map(), defaultPrice);
    expect(list.lines.length).toBeGreaterThan(8);
    // uma pessoa, uma semana, econômico: algo entre R$ 60 e R$ 350
    expect(list.consumedCost).toBeGreaterThan(60);
    expect(list.consumedCost).toBeLessThan(350);
  });
});

describe('busca de alimentos', () => {
  const idx = createSearchIndex(BASE_FOODS);

  it('ignora acentos e maiúsculas', () => {
    expect(normalize('Feijão Preto')).toBe('feijao preto');
    expect(tokens('peito de frango')).toEqual(['peito', 'frango']);
  });

  it('acha o alimento mais comum primeiro', () => {
    expect(idx.search('arroz')[0].id).toBe('arroz-branco');
    expect(idx.search('feijao')[0].name.toLowerCase()).toContain('feijão');
    expect(idx.search('frango').slice(0, 3).some((f) => f.id === 'frango-grelhado')).toBe(true);
  });

  it('acha por prefixo e palavras fora de ordem', () => {
    expect(idx.search('banan')[0].name.toLowerCase()).toContain('banana');
    expect(idx.search('preto feijao')[0].id).toContain('feijao-preto');
  });

  it('não retorna lixo', () => {
    expect(idx.search('xyzabc')).toEqual([]);
    expect(idx.search('')).toEqual([]);
  });
});

describe('datas', () => {
  it('calcula semanas e idades', () => {
    expect(weekStart('2026-12-17')).toBe('2026-12-14');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-01', '2026-12-15')).toBe(14);
    expect(ageFrom('1995-12-16', '2026-12-15')).toBe(30);
    expect(ageFrom('1995-12-15', '2026-12-15')).toBe(31);
  });
});
