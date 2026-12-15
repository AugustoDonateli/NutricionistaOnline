import type { Food } from '../food';
import { macrosFor, sumMacros } from '../food';
import type { Macros, MacrosWithFiber } from '../types';

/**
 * Calculador de porções do montador.
 *
 * A IA (ou as regras) escolhe QUAIS alimentos entram; este módulo decide QUANTO
 * de cada um, por mínimos quadrados ponderados com limites (descida por coordenadas),
 * seguido de arredondamento para medidas caseiras e uma busca local.
 * É determinístico, rápido (< 1 ms por prato) e nunca erra conta.
 */

export interface SolverItem {
  food: Food;
  /** Quantidade fixa (o usuário ajustou ou travou). */
  locked?: boolean;
  grams?: number;
  min?: number;
  max?: number;
  /** Porção preferida (puxa a solução para perto dela). */
  prefer?: number;
  /** Força da preferência (1 = normal; vegetais usam um valor alto, ficando quase fixos). */
  stiffness?: number;
}

export type Fit = 'great' | 'good' | 'fair' | 'poor';

export interface SolveResult {
  grams: number[];
  totals: MacrosWithFiber;
  /** Diferença (total − meta) por macro. */
  diff: Macros;
  fit: Fit;
  /** Valor do objetivo (menor é melhor). Útil para comparar alternativas. */
  score: number;
}

const KEYS = ['kcal', 'protein', 'carbs', 'fat'] as const;
type Key = (typeof KEYS)[number];

const DEFAULT_WEIGHTS: Record<Key, number> = { kcal: 3, protein: 4, carbs: 1, fat: 1.5 };
const LAMBDA = 0.06;

function coef(food: Food, k: Key): number {
  const p = food.per100;
  switch (k) {
    case 'kcal':
      return p.kcal / 100;
    case 'protein':
      return p.p / 100;
    case 'carbs':
      return p.c / 100;
    case 'fat':
      return p.f / 100;
  }
}

function scales(t: Macros): Record<Key, number> {
  return {
    kcal: Math.max(t.kcal, 150),
    protein: Math.max(t.protein, 12),
    carbs: Math.max(t.carbs, 20),
    fat: Math.max(t.fat, 6),
  };
}

export function stiffnessFor(food: Food): number {
  if (food.roles.includes('veg_raw') || food.roles.includes('veg_cooked')) return 25;
  if (food.roles.includes('drink')) return 25;
  if (food.roles.includes('fat_add')) return 2;
  if (food.roles.includes('fruit')) return 3;
  return 1;
}

export function solvePortions(
  items: SolverItem[],
  target: Macros,
  weights: Partial<Record<Key, number>> = {},
): SolveResult {
  const w = { ...DEFAULT_WEIGHTS, ...weights };
  const s = scales(target);
  const n = items.length;
  if (n === 0) {
    const totals = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    return { grams: [], totals, diff: diffOf(totals, target), fit: 'poor', score: Infinity };
  }

  const lo = items.map((it) => (it.locked ? (it.grams ?? 0) : (it.min ?? it.food.portion[0])));
  const hi = items.map((it) => (it.locked ? (it.grams ?? 0) : (it.max ?? it.food.portion[2])));
  const pref = items.map((it) => Math.max(1, it.prefer ?? it.grams ?? it.food.portion[1]));
  const stiff = items.map((it) => (it.stiffness ?? stiffnessFor(it.food)) * LAMBDA);
  const A = items.map((it) => KEYS.map((k) => coef(it.food, k)));
  const x = items.map((it, i) => (it.locked ? (it.grams ?? 0) : clamp(it.grams ?? pref[i], lo[i], hi[i])));

  const residual = KEYS.map((k, m) => items.reduce((acc, _it, i) => acc + A[i][m] * x[i], 0) - target[k]);

  // Descida por coordenadas: o objetivo é quadrático e convexo, então cada passo é exato.
  for (let sweep = 0; sweep < 400; sweep++) {
    let maxDelta = 0;
    for (let i = 0; i < n; i++) {
      if (items[i].locked) continue;
      let num = (stiff[i] * pref[i]) / (pref[i] * pref[i]);
      let den = stiff[i] / (pref[i] * pref[i]);
      for (let m = 0; m < KEYS.length; m++) {
        const k = KEYS[m];
        const a = A[i][m];
        if (a === 0) continue;
        const rWithout = residual[m] - a * x[i];
        num -= (w[k] * a * rWithout) / (s[k] * s[k]);
        den += (w[k] * a * a) / (s[k] * s[k]);
      }
      const next = clamp(den > 0 ? num / den : x[i], lo[i], hi[i]);
      const delta = next - x[i];
      if (delta !== 0) {
        for (let m = 0; m < KEYS.length; m++) residual[m] += A[i][m] * delta;
        x[i] = next;
        maxDelta = Math.max(maxDelta, Math.abs(delta));
      }
    }
    if (maxDelta < 0.01) break;
  }

  // Arredondamento para o passo de cada alimento + busca local.
  const objective = (g: number[]) => objectiveOf(items, g, target, w, s, pref, stiff);
  const g = items.map((it, i) => (it.locked ? x[i] : snap(x[i], it.food.step, lo[i], hi[i])));
  let best = objective(g);
  for (let iter = 0; iter < 60; iter++) {
    let improved = false;
    for (let i = 0; i < n; i++) {
      if (items[i].locked) continue;
      const step = items[i].food.step;
      for (const dir of [-1, 1]) {
        const cand = g[i] + dir * step;
        if (cand < lo[i] - 1e-9 || cand > hi[i] + 1e-9) continue;
        const old = g[i];
        g[i] = round2(cand);
        const v = objective(g);
        if (v + 1e-12 < best) {
          best = v;
          improved = true;
        } else {
          g[i] = old;
        }
      }
    }
    if (!improved) break;
  }

  const totals = sumMacros(items.map((it, i) => macrosFor(it.food, g[i])));
  const diff = diffOf(totals, target);
  return { grams: g, totals, diff, fit: classifyFit(totals, target), score: best };
}

function objectiveOf(
  items: SolverItem[],
  g: number[],
  target: Macros,
  w: Record<Key, number>,
  s: Record<Key, number>,
  pref: number[],
  stiff: number[],
): number {
  const totals = sumMacros(items.map((it, i) => macrosFor(it.food, g[i])));
  let v = 0;
  for (const k of KEYS) {
    const d = (totals[k] - target[k]) / s[k];
    v += w[k] * d * d;
  }
  for (let i = 0; i < items.length; i++) {
    if (items[i].locked) continue;
    const d = (g[i] - pref[i]) / pref[i];
    v += stiff[i] * d * d;
  }
  return v;
}

export function classifyFit(totals: Macros, target: Macros): Fit {
  if (target.kcal <= 0) return 'poor';
  const kcalErr = Math.abs(totals.kcal - target.kcal) / target.kcal;
  const pErr = Math.abs(totals.protein - target.protein);
  const pTol = (frac: number, min: number) => Math.max(min, target.protein * frac);
  if (kcalErr <= 0.05 && pErr <= pTol(0.08, 4)) return 'great';
  if (kcalErr <= 0.1 && pErr <= pTol(0.15, 7)) return 'good';
  if (kcalErr <= 0.18 && pErr <= pTol(0.3, 12)) return 'fair';
  return 'poor';
}

export const FIT_LABEL: Record<Fit, string> = {
  great: 'Na medida',
  good: 'Bem perto da meta',
  fair: 'Um pouco fora da meta',
  poor: 'Longe da meta',
};

function diffOf(t: Macros, target: Macros): Macros {
  return {
    kcal: t.kcal - target.kcal,
    protein: t.protein - target.protein,
    carbs: t.carbs - target.carbs,
    fat: t.fat - target.fat,
  };
}

function snap(v: number, step: number, lo: number, hi: number): number {
  if (step <= 0) return v;
  let r = Math.round(v / step) * step;
  if (r < lo) r = Math.ceil(lo / step - 1e-9) * step;
  if (r > hi) r = Math.floor(hi / step + 1e-9) * step;
  return round2(clamp(r, Math.min(lo, hi), hi));
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

function round2(v: number) {
  return Math.round(v * 100) / 100;
}
