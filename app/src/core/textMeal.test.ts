import { describe, expect, it } from 'vitest';
import { BASE_FOODS } from '@/data/catalog';
import { createSearchIndex } from './search';
import { parseMealText } from './textMeal';

const { search } = createSearchIndex(BASE_FOODS);
const parse = (t: string) => parseMealText(t, search);

describe('leitor de refeição sem IA', () => {
  it('entende unidades, números por extenso e medidas caseiras', () => {
    const r = parse('2 ovos, um pão francês e 200 ml de leite');
    expect(r.items.map((i) => i.food_id)).toEqual([expect.stringMatching(/^ovo/), expect.stringMatching(/^pao-frances/), expect.stringMatching(/^leite/)]);
    expect(r.items[0].grams).toBeGreaterThanOrEqual(90);
    expect(r.items[0].grams).toBeLessThanOrEqual(110);
    expect(r.items[1].grams).toBe(50);
    expect(r.items[2].grams).toBe(200);
  });

  it('usa a medida do catálogo e a porção típica quando não há quantidade', () => {
    const r = parse('3 colheres de sopa de arroz com feijão');
    expect(r.items[0].food_id).toBe('arroz-branco');
    expect(r.items[0].grams).toBe(75);
    expect(r.items[1].food_id).toMatch(/^feijao/);
    expect(r.items[1].confidence).toBe('media');
  });

  it('aceita frações e gramas', () => {
    const r = parse('1/2 banana + 150g frango grelhado');
    expect(r.items[0].food_id).toBe('banana');
    expect(r.items[0].grams).toBe(35);
    expect(r.items[1].grams).toBe(150);
  });

  it('lista o que não reconheceu', () => {
    const r = parse('2 ovos e xpto-inexistente');
    expect(r.items).toHaveLength(1);
    expect(r.missing).toEqual(['xpto-inexistente']);
  });
});
