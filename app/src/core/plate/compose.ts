import type { DietFilter, Food, FoodIndex, MealKind, Role, Zone } from '../food';
import { isAllowed, macrosFor, sumMacros } from '../food';
import type { MealTag } from '../nutrition/meals';
import { rng, weightedPick } from '../random';
import type { BudgetLevel, Macros, MacrosWithFiber } from '../types';
import type { Fit } from './solver';
import { classifyFit, solvePortions } from './solver';

/**
 * Montagem de refeições: escolhe QUAIS alimentos entram (por modelos de refeição
 * brasileiros + preferências, despensa, orçamento e variedade) e chama o
 * calculador para decidir QUANTO de cada um.
 */

export type Container = 'prato' | 'bowl' | 'lanche';

export interface PlateItem {
  foodId: string;
  grams: number;
  slotKey: string;
  locked?: boolean;
}

export interface Plate {
  templateId: string;
  container: Container;
  items: PlateItem[];
  targets: Macros;
  totals: MacrosWithFiber;
  fit: Fit;
  /** Custo estimado em R$. */
  cost: number;
}

export interface ComposeContext {
  catalog: FoodIndex;
  filter: DietFilter;
  likes: string[];
  budget: BudgetLevel;
  /** Despensa: id do item de mercado -> gramas disponíveis. */
  pantry: Map<string, number>;
  /** Preço em R$/kg do item de mercado (o do usuário, se houver, senão o médio). */
  price: (marketId: string) => number | undefined;
  /** Quantas vezes cada alimento apareceu recentemente (para variar). */
  recent: Map<string, number>;
  seed: string;
}

interface SlotSpec {
  key: string;
  roles?: Role[];
  zones?: Zone[];
  kinds?: string[];
  ids?: string[];
  /** Probabilidade de incluir (1 = sempre). */
  optional?: number;
}

export interface Template {
  id: string;
  label: string;
  meals: MealKind[];
  container: Container;
  weight: number;
  slots: SlotSpec[];
  supplements?: boolean;
  /** Peso extra quando a refeição é pré ou pós-treino. */
  tagBoost?: Partial<Record<MealTag, number>>;
}

const DRINKS = ['cafe-com-leite', 'cafe', 'leite-integral', 'leite-desnatado', 'leite-sem-lactose', 'bebida-soja', 'cha', 'suco-laranja'];
const BOWL_BASE = ['iogurte-natural', 'iogurte-desnatado', 'iogurte-grego', 'iogurte-proteico', 'acai'];
const BOWL_FRUIT = ['banana', 'banana-nanica', 'morango', 'mamao', 'maca', 'manga', 'kiwi', 'uva', 'abacaxi', 'pera'];
const BREADS = ['pao-frances', 'pao-forma', 'pao-integral', 'pao-aveia', 'wrap'];
const LIGHT_SNACK_PROT = [
  'ovo-cozido', 'ovo-mexido', 'queijo-minas', 'mussarela', 'queijo-prato', 'peito-peru', 'presunto',
  'frango-desfiado', 'atum-agua', 'cottage', 'requeijao-light', 'ricota', 'crepioca', 'tofu', 'queijo-meia-cura',
];

export const TEMPLATES: Template[] = [
  {
    id: 'pf',
    label: 'Prato feito',
    meals: ['almoco', 'jantar'],
    container: 'prato',
    weight: 3,
    slots: [
      { key: 'base', roles: ['carb_base'], zones: ['base'] },
      { key: 'feijao', roles: ['legume'], zones: ['leguminosa'], optional: 0.85 },
      { key: 'proteina', roles: ['protein_main'], zones: ['proteina'] },
      { key: 'folhas', roles: ['veg_raw'], kinds: ['folha'] },
      { key: 'salada', roles: ['veg_raw'], kinds: ['cru'], optional: 0.8 },
      { key: 'legume', roles: ['veg_cooked'], optional: 0.6 },
      { key: 'azeite', ids: ['azeite'], optional: 0.7 },
    ],
  },
  {
    id: 'prato-leve',
    label: 'Prato leve',
    meals: ['jantar'],
    container: 'prato',
    weight: 1,
    slots: [
      { key: 'proteina', roles: ['protein_main'], zones: ['proteina'] },
      { key: 'base', roles: ['carb_base'], kinds: ['tuberculo'] },
      { key: 'legume', roles: ['veg_cooked'] },
      { key: 'legume2', roles: ['veg_cooked'], optional: 0.6 },
      { key: 'folhas', roles: ['veg_raw'], kinds: ['folha'] },
      { key: 'azeite', ids: ['azeite'], optional: 0.6 },
    ],
  },
  {
    id: 'massa',
    label: 'Macarrão com proteína',
    meals: ['almoco', 'jantar'],
    container: 'prato',
    weight: 0.6,
    slots: [
      { key: 'base', ids: ['macarrao', 'macarrao-integral'] },
      { key: 'proteina', ids: ['patinho-moido', 'frango-desfiado', 'frango-grelhado', 'atum-agua', 'acem-moido', 'tofu', 'pts', 'camarao'] },
      { key: 'legume', roles: ['veg_cooked'], optional: 0.6 },
      { key: 'folhas', roles: ['veg_raw'], kinds: ['folha'] },
      { key: 'queijo', ids: ['parmesao'], optional: 0.35 },
    ],
  },
  {
    id: 'cafe-pao',
    label: 'Pão com proteína',
    meals: ['cafe', 'lanche'],
    container: 'lanche',
    weight: 2,
    tagBoost: { pre: 1.5 },
    slots: [
      { key: 'pao', ids: BREADS },
      { key: 'proteina', ids: LIGHT_SNACK_PROT },
      { key: 'proteina2', ids: ['queijo-minas', 'mussarela', 'peito-peru', 'requeijao-light', 'cottage'], optional: 0.35 },
      { key: 'fruta', roles: ['fruit'], zones: ['fruta'], optional: 0.75 },
      { key: 'bebida', ids: DRINKS, optional: 0.75 },
    ],
  },
  {
    id: 'cafe-tapioca',
    label: 'Tapioca ou cuscuz',
    meals: ['cafe', 'lanche', 'jantar'],
    container: 'lanche',
    weight: 1,
    tagBoost: { pre: 1.2 },
    slots: [
      { key: 'pao', ids: ['tapioca', 'crepioca', 'cuscuz-milho'] },
      { key: 'proteina', ids: LIGHT_SNACK_PROT },
      { key: 'fruta', roles: ['fruit'], zones: ['fruta'], optional: 0.6 },
      { key: 'bebida', ids: DRINKS, optional: 0.7 },
    ],
  },
  {
    id: 'bowl',
    label: 'Bowl de iogurte',
    meals: ['cafe', 'lanche', 'ceia'],
    container: 'bowl',
    weight: 1.3,
    tagBoost: { pre: 1.3 },
    slots: [
      { key: 'base', ids: BOWL_BASE },
      { key: 'cereal', ids: ['aveia', 'granola', 'cereal-matinal'] },
      { key: 'fruta', ids: BOWL_FRUIT },
      { key: 'gordura', ids: ['pasta-amendoim', 'chia', 'castanha-para', 'castanha-caju', 'amendoa', 'nozes', 'linhaca'], optional: 0.6 },
      { key: 'mel', ids: ['mel'], optional: 0.15 },
    ],
  },
  {
    id: 'shake',
    label: 'Vitamina com whey',
    meals: ['cafe', 'lanche', 'ceia'],
    container: 'bowl',
    weight: 1.1,
    supplements: true,
    tagBoost: { pos: 2.5, pre: 0.6 },
    slots: [
      { key: 'whey', ids: ['whey'] },
      { key: 'fruta', ids: ['banana', 'banana-nanica', 'morango', 'mamao', 'manga', 'abacate'] },
      { key: 'cereal', ids: ['aveia'], optional: 0.7 },
      { key: 'leite', ids: ['leite-desnatado', 'leite-integral', 'leite-sem-lactose', 'bebida-soja'], optional: 0.6 },
      { key: 'gordura', ids: ['pasta-amendoim'], optional: 0.3 },
    ],
  },
  {
    id: 'sanduiche',
    label: 'Sanduíche',
    meals: ['lanche', 'ceia'],
    container: 'lanche',
    weight: 1.1,
    tagBoost: { pos: 1.5, pre: 1.2 },
    slots: [
      { key: 'pao', ids: BREADS },
      { key: 'proteina', ids: ['frango-desfiado', 'atum-agua', 'ovo-cozido', 'peito-peru', 'queijo-minas', 'mussarela', 'cottage'] },
      { key: 'folhas', ids: ['alface', 'rucula', 'tomate'], optional: 0.5 },
      { key: 'fruta', roles: ['fruit'], zones: ['fruta'], optional: 0.4 },
    ],
  },
  {
    id: 'fruta-castanha',
    label: 'Fruta com castanhas',
    meals: ['lanche', 'ceia'],
    container: 'lanche',
    weight: 0.8,
    tagBoost: { pre: 1.1 },
    slots: [
      { key: 'fruta', roles: ['fruit'], zones: ['fruta'] },
      { key: 'gordura', ids: ['castanha-para', 'castanha-caju', 'amendoim', 'amendoa', 'nozes', 'pasta-amendoim'] },
      { key: 'proteina', ids: ['iogurte-natural', 'iogurte-proteico', 'queijo-minas', 'ovo-cozido', 'cottage'], optional: 0.65 },
    ],
  },
  {
    id: 'ceia-leve',
    label: 'Ceia leve',
    meals: ['ceia', 'lanche'],
    container: 'lanche',
    weight: 1,
    slots: [
      { key: 'proteina', ids: ['iogurte-natural', 'iogurte-proteico', 'iogurte-grego', 'cottage', 'queijo-minas', 'ovo-cozido', 'ovo-mexido', 'leite-desnatado'] },
      { key: 'fruta', roles: ['fruit'], zones: ['fruta'], optional: 0.5 },
      { key: 'cereal', ids: ['aveia', 'chia'], optional: 0.3 },
    ],
  },
];

export const TEMPLATE_LABEL: Record<string, string> = Object.fromEntries(TEMPLATES.map((t) => [t.id, t.label]));

const BUDGET_PER_REAL: Record<BudgetLevel, number> = { economico: 0.18, moderado: 0.07, livre: 0.015 };

export function candidatesFor(slot: SlotSpec, kind: MealKind, ctx: ComposeContext, used: Set<string>): Food[] {
  const pool = slot.ids ? slot.ids.map((id) => ctx.catalog.get(id)).filter((f): f is Food => !!f) : ctx.catalog.all();
  return pool.filter((f) => {
    if (used.has(f.id)) return false;
    if (!f.auto && !slot.ids) return false;
    if (!isAllowed(f, ctx.filter)) return false;
    if (!slot.ids) {
      if (!f.meals.includes(kind)) return false;
      if (slot.roles && !slot.roles.some((r) => f.roles.includes(r))) return false;
      if (slot.zones && !slot.zones.includes(f.zone)) return false;
      if (slot.kinds && !slot.kinds.includes(f.kind)) return false;
    }
    return true;
  });
}

export function foodCost(food: Food, grams: number, ctx: Pick<ComposeContext, 'price'>): number {
  if (!food.market) return 0;
  const price = ctx.price(food.market.id);
  if (price == null) return 0;
  return (grams * food.market.factor * price) / 1000;
}

export function scoreCandidate(food: Food, ctx: ComposeContext, rand: () => number): number {
  let s = 0.4 + food.pop;
  if (ctx.likes.includes(food.id)) s += 0.9;
  if (food.market) {
    const have = ctx.pantry.get(food.market.id) ?? 0;
    const need = food.portion[1] * food.market.factor;
    if (have >= need) s += 0.7;
    else if (have > 0) s += 0.3;
  }
  s -= BUDGET_PER_REAL[ctx.budget] * foodCost(food, food.portion[1], ctx);
  s -= 0.55 * (ctx.recent.get(food.id) ?? 0);
  s += rand() * 0.5;
  return s;
}

function pickFood(cands: Food[], ctx: ComposeContext, rand: () => number): Food | undefined {
  if (!cands.length) return undefined;
  const scored = cands.map((f) => ({ f, s: scoreCandidate(f, ctx, rand) })).sort((a, b) => b.s - a.s);
  const top = scored.slice(0, 5);
  return weightedPick(top, (x) => Math.max(0.02, x.s) ** 3, rand)?.f;
}

export function templatesFor(kind: MealKind, ctx: ComposeContext, tag?: MealTag): Template[] {
  return TEMPLATES.filter((t) => t.meals.includes(kind) && (!t.supplements || ctx.filter.useSupplements !== false)).map((t) => ({
    ...t,
    weight: t.weight * (tag && t.tagBoost?.[tag] ? t.tagBoost[tag]! : 1),
  }));
}

/** Monta um prato a partir de um modelo, escolhendo alimentos e calculando as porções. */
function buildFromTemplate(t: Template, kind: MealKind, targets: Macros, ctx: ComposeContext, rand: () => number): Plate | null {
  const used = new Set<string>();
  const chosen: { food: Food; slotKey: string }[] = [];
  for (const slot of t.slots) {
    if (slot.optional != null && rand() > slot.optional) continue;
    const food = pickFood(candidatesFor(slot, kind, ctx, used), ctx, rand);
    if (!food) {
      if (slot.optional == null) return null; // obrigatório sem opção: modelo inviável
      continue;
    }
    used.add(food.id);
    chosen.push({ food, slotKey: slot.key });
  }
  if (!chosen.length) return null;
  return solvePlate(
    t.id,
    t.container,
    chosen.map((c) => ({ foodId: c.food.id, grams: c.food.portion[1], slotKey: c.slotKey })),
    targets,
    ctx,
  );
}

/** Recalcula as porções dos itens não travados de um prato. */
export function solvePlate(
  templateId: string,
  container: Container,
  items: PlateItem[],
  targets: Macros,
  ctx: Pick<ComposeContext, 'catalog' | 'price'>,
): Plate {
  const resolved = items
    .map((it) => ({ it, food: ctx.catalog.get(it.foodId) }))
    .filter((x): x is { it: PlateItem; food: Food } => !!x.food);
  const res = solvePortions(
    resolved.map(({ it, food }) => ({
      food,
      locked: it.locked,
      grams: it.grams,
      prefer: it.locked ? it.grams : food.portion[1],
    })),
    targets,
  );
  const newItems = resolved.map(({ it }, i) => ({ ...it, grams: res.grams[i] }));
  return finalize(templateId, container, newItems, targets, ctx);
}

/** Calcula totais, custo e ajuste de um prato sem mexer nas porções. */
export function finalize(
  templateId: string,
  container: Container,
  items: PlateItem[],
  targets: Macros,
  ctx: Pick<ComposeContext, 'catalog' | 'price'>,
): Plate {
  const withFood = items.map((it) => ({ it, food: ctx.catalog.get(it.foodId) })).filter((x) => !!x.food) as {
    it: PlateItem;
    food: Food;
  }[];
  const nonZero = withFood.filter((x) => x.it.grams > 0);
  const totals = sumMacros(nonZero.map((x) => macrosFor(x.food, x.it.grams)));
  const cost = nonZero.reduce((s, x) => s + foodCost(x.food, x.it.grams, ctx), 0);
  return {
    templateId,
    container,
    items: nonZero.map((x) => x.it),
    targets,
    totals,
    fit: classifyFit(totals, targets),
    cost: Math.round(cost * 100) / 100,
  };
}

const FIT_PENALTY: Record<Fit, number> = { great: 0, good: 0.15, fair: 1, poor: 4 };

function plateRank(p: Plate, ctx: ComposeContext): number {
  // erro relativo de calorias e proteína + custo (conforme orçamento) + modelo
  const k = Math.abs(p.totals.kcal - p.targets.kcal) / Math.max(p.targets.kcal, 1);
  const pr = Math.abs(p.totals.protein - p.targets.protein) / Math.max(p.targets.protein, 10);
  return FIT_PENALTY[p.fit] + k * 2 + pr * 2 + BUDGET_PER_REAL[ctx.budget] * p.cost * 0.15;
}

export interface MealRequest {
  kind: MealKind;
  targets: Macros;
  tag?: MealTag;
  /** Força um modelo específico. */
  templateId?: string;
  /** Alimentos que não devem aparecer (ex.: para gerar uma alternativa). */
  avoid?: string[];
  attempts?: number;
}

/** Gera uma refeição: tenta vários modelos/combinações e fica com a que melhor bate a meta. */
export function composeMeal(req: MealRequest, ctx: ComposeContext): Plate | null {
  const rand = rng(`${ctx.seed}|${req.kind}|${req.templateId ?? ''}`);
  const avoidCtx: ComposeContext = req.avoid?.length
    ? { ...ctx, filter: { ...ctx.filter, dislikes: [...ctx.filter.dislikes, ...req.avoid] } }
    : ctx;
  let templates = templatesFor(req.kind, avoidCtx, req.tag);
  if (req.templateId) templates = templates.filter((t) => t.id === req.templateId);
  if (!templates.length) return null;
  let best: { plate: Plate; rank: number } | null = null;
  const attempts = req.attempts ?? 6;
  for (let a = 0; a < attempts; a++) {
    const t = weightedPick(templates, (x) => x.weight, rand)!;
    const plate = buildFromTemplate(t, req.kind, req.targets, avoidCtx, rand);
    if (!plate) continue;
    const rank = plateRank(plate, ctx);
    if (!best || rank < best.rank) best = { plate, rank };
    if (best.plate.fit === 'great' && a >= 2) break;
  }
  return best?.plate ?? null;
}

// ---------------------------------------------------------------------------
// Interações do montador
// ---------------------------------------------------------------------------

/** Slot (no modelo) de um item, para achar substitutos equivalentes. */
function slotSpecFor(plate: Plate, item: PlateItem, food: Food): SlotSpec {
  const t = TEMPLATES.find((x) => x.id === plate.templateId);
  const spec = t?.slots.find((s) => s.key === item.slotKey);
  if (spec) return spec;
  // item adicionado manualmente: usa a zona e os papéis do próprio alimento
  return { key: item.slotKey, roles: food.roles, zones: [food.zone] };
}

/** Alternativas para trocar um item, já com as porções recalculadas. */
export function swapOptions(plate: Plate, index: number, kind: MealKind, ctx: ComposeContext, limit = 8): Plate[] {
  const item = plate.items[index];
  const food = item && ctx.catalog.get(item.foodId);
  if (!item || !food) return [];
  const used = new Set(plate.items.map((i) => i.foodId));
  const spec = slotSpecFor(plate, item, food);
  let cands = candidatesFor(spec, kind, ctx, used);
  if (cands.length < 3) {
    // amplia a busca para a mesma zona
    cands = candidatesFor({ key: spec.key, zones: [food.zone] }, kind, ctx, used);
  }
  const rand = rng(`${ctx.seed}|swap|${item.foodId}`);
  const ranked = cands
    .map((f) => ({ f, s: scoreCandidate(f, { ...ctx, recent: new Map() }, rand) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, limit * 2);
  const plates = ranked.map(({ f }) => {
    const items = plate.items.map((it, i) =>
      i === index ? { foodId: f.id, grams: f.portion[1], slotKey: it.slotKey } : { ...it },
    );
    return solvePlate(plate.templateId, plate.container, items, plate.targets, ctx);
  });
  return plates
    .map((p) => ({ p, r: plateRank(p, ctx) }))
    .sort((a, b) => a.r - b.r)
    .slice(0, limit)
    .map((x) => x.p);
}

/** Usuário ajustou a porção de um item: trava esse item e recalcula o resto. */
export function setPortion(plate: Plate, index: number, grams: number, ctx: Pick<ComposeContext, 'catalog' | 'price'>, rebalance = true): Plate {
  const items = plate.items.map((it, i) => (i === index ? { ...it, grams: Math.max(0, grams), locked: true } : { ...it }));
  return rebalance
    ? solvePlate(plate.templateId, plate.container, items, plate.targets, ctx)
    : finalize(plate.templateId, plate.container, items, plate.targets, ctx);
}

export function toggleLock(plate: Plate, index: number): Plate {
  return { ...plate, items: plate.items.map((it, i) => (i === index ? { ...it, locked: !it.locked } : it)) };
}

export function addItem(plate: Plate, foodId: string, ctx: Pick<ComposeContext, 'catalog' | 'price'>, grams?: number): Plate {
  const food = ctx.catalog.get(foodId);
  if (!food) return plate;
  const item: PlateItem = { foodId, grams: grams ?? food.portion[1], slotKey: `extra-${food.zone}-${plate.items.length}`, locked: grams != null };
  return solvePlate(plate.templateId, plate.container, [...plate.items, item], plate.targets, ctx);
}

export function removeItem(plate: Plate, index: number, ctx: Pick<ComposeContext, 'catalog' | 'price'>): Plate {
  return solvePlate(
    plate.templateId,
    plate.container,
    plate.items.filter((_, i) => i !== index),
    plate.targets,
    ctx,
  );
}

/** Recalcula tudo (destrava os itens). */
export function rebalance(plate: Plate, ctx: Pick<ComposeContext, 'catalog' | 'price'>): Plate {
  return solvePlate(
    plate.templateId,
    plate.container,
    plate.items.map((it) => ({ ...it, locked: false })),
    plate.targets,
    ctx,
  );
}
