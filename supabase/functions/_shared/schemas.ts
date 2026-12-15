import { z } from 'npm:zod@4';

/**
 * Esquemas de saída (JSON Schema para o modelo + zod para validar a resposta).
 * Os esquemas usam só recursos aceitos por structured outputs: objetos fechados, campos obrigatórios e enums.
 */

const confidence = { type: 'string', enum: ['alta', 'media', 'baixa'] };

export const MEAL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items', 'question', 'notes'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['food_id', 'name', 'grams', 'household', 'confidence', 'kcal_100g', 'protein_100g', 'carbs_100g', 'fat_100g', 'fiber_100g'],
        properties: {
          food_id: { type: 'string', description: 'id do catálogo, ou vazio se não houver correspondência' },
          name: { type: 'string' },
          grams: { type: 'number' },
          household: { type: 'string', description: 'quantidade em medida caseira, ex.: "2 colheres de servir"' },
          confidence,
          kcal_100g: { type: 'number' },
          protein_100g: { type: 'number' },
          carbs_100g: { type: 'number' },
          fat_100g: { type: 'number' },
          fiber_100g: { type: 'number' },
        },
      },
    },
    question: { type: 'string' },
    notes: { type: 'string' },
  },
} as const;

const num = z.number().finite();

export const MealOut = z.object({
  items: z
    .array(
      z.object({
        food_id: z.string(),
        name: z.string(),
        grams: num,
        household: z.string(),
        confidence: z.enum(['alta', 'media', 'baixa']),
        kcal_100g: num,
        protein_100g: num,
        carbs_100g: num,
        fat_100g: num,
        fiber_100g: num,
      }),
    )
    .max(40),
  question: z.string(),
  notes: z.string(),
});
export type MealOut = z.infer<typeof MealOut>;

export const PANTRY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['kind', 'items', 'notes'],
  properties: {
    kind: { type: 'string', enum: ['despensa', 'geladeira', 'compras', 'nota', 'outro'] },
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['market_id', 'name', 'quantity_g', 'units', 'price_paid', 'confidence'],
        properties: {
          market_id: { type: 'string' },
          name: { type: 'string' },
          quantity_g: { type: 'number' },
          units: { type: 'number' },
          price_paid: { type: 'number' },
          confidence,
        },
      },
    },
    notes: { type: 'string' },
  },
} as const;

export const PantryOut = z.object({
  kind: z.enum(['despensa', 'geladeira', 'compras', 'nota', 'outro']),
  items: z
    .array(
      z.object({
        market_id: z.string(),
        name: z.string(),
        quantity_g: num,
        units: num,
        price_paid: num,
        confidence: z.enum(['alta', 'media', 'baixa']),
      }),
    )
    .max(80),
  notes: z.string(),
});
export type PantryOut = z.infer<typeof PantryOut>;

const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0));

/** Saneia a saída: ids inexistentes viram vazio, números ficam em faixas plausíveis. */
export function cleanMeal(out: MealOut, validIds: (id: string) => boolean): MealOut {
  return {
    question: out.question.slice(0, 200),
    notes: out.notes.slice(0, 240),
    items: out.items
      .filter((i) => i.name.trim() && i.grams > 0)
      .map((i) => ({
        ...i,
        food_id: i.food_id && validIds(i.food_id) ? i.food_id : '',
        name: i.name.slice(0, 80),
        household: i.household.slice(0, 60),
        grams: Math.round(clampN(i.grams, 1, 2000)),
        kcal_100g: clampN(i.kcal_100g, 0, 900),
        protein_100g: clampN(i.protein_100g, 0, 100),
        carbs_100g: clampN(i.carbs_100g, 0, 100),
        fat_100g: clampN(i.fat_100g, 0, 100),
        fiber_100g: clampN(i.fiber_100g, 0, 60),
      })),
  };
}

export function cleanPantry(out: PantryOut, validIds: (id: string) => boolean): PantryOut {
  return {
    kind: out.kind,
    notes: out.notes.slice(0, 240),
    items: out.items
      .filter((i) => i.name.trim())
      .map((i) => ({
        ...i,
        market_id: i.market_id && validIds(i.market_id) ? i.market_id : '',
        name: i.name.slice(0, 80),
        quantity_g: Math.round(clampN(i.quantity_g, 0, 50000)),
        units: Math.round(clampN(i.units, 0, 100)),
        price_paid: Math.round(clampN(i.price_paid, 0, 5000) * 100) / 100,
      })),
  };
}
