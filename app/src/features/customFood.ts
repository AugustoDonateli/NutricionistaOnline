import type { Food, Per100 } from '@/core/food';
import { uid } from '@/lib/id';
import { Platform } from 'react-native';

/** Cria um alimento do usuário a partir dos dados do rótulo (por 100 g). */
export function makeCustomFood(input: {
  id?: string;
  name: string;
  brand?: string;
  barcode?: string;
  per100: Per100;
  servingG?: number;
  source?: Food['source'];
}): Food {
  const serving = input.servingG && input.servingG > 0 ? Math.round(input.servingG) : 100;
  const p = input.per100;
  const proteinShare = p.kcal > 0 ? (p.p * 4) / p.kcal : 0;
  const liquid = /bebida|suco|leite|iogurte|refrigerante|achocolatado|isot[oô]nico|ch[aá]\b|caf[eé]/i.test(input.name);
  return {
    id: input.id ?? `custom-${uid().slice(0, 8)}`,
    name: input.name.trim(),
    brand: input.brand?.trim() || undefined,
    barcode: input.barcode,
    kind: 'custom',
    zone: liquid ? 'copo' : proteinShare > 0.35 ? 'proteina' : 'extra',
    roles: [],
    meals: ['cafe', 'lanche', 'almoco', 'jantar', 'ceia'],
    per100: { kcal: round1(p.kcal), p: round1(p.p), c: round1(p.c), f: round1(p.f), fib: round1(p.fib) },
    measures: input.servingG ? [{ label: 'porção do rótulo', g: serving }] : [],
    portion: [Math.max(5, Math.round(serving / 4)), serving, serving * 3],
    step: 5,
    tags: [],
    pop: 0.3,
    auto: false,
    source: input.source ?? 'user',
    look: liquid ? { shape: 'liquid', color: '#E9DCC7', accent: '#CDB89A' } : { shape: 'mixed', color: '#D9B27C', accent: '#A9824F' },
    custom: true,
  };
}

function round1(n: number) {
  return Math.round((Number.isFinite(n) ? n : 0) * 10) / 10;
}

export interface OffProduct {
  name: string;
  brand?: string;
  per100: Per100;
  servingG?: number;
}

/**
 * Busca um produto pelo código de barras no Open Food Facts (base aberta, licença ODbL).
 * Retorna null se não encontrar ou se faltarem os dados nutricionais.
 */
export async function lookupBarcode(code: string): Promise<OffProduct | null> {
  const clean = code.replace(/\D/g, '');
  if (clean.length < 8) return null;
  const url = `https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=product_name,product_name_pt,brands,nutriments,serving_quantity`;
  const headers: Record<string, string> = {};
  // no navegador não dá para definir User-Agent; no celular, identificamos o app de forma genérica
  if (Platform.OS !== 'web') headers['User-Agent'] = 'PratoApp/0.1 (app de planejamento alimentar)';
  const res = await fetch(url, { headers });
  if (!res.ok) return null;
  const json = (await res.json()) as { status?: number; product?: Record<string, unknown> };
  if (json.status !== 1 || !json.product) return null;
  const pr = json.product as {
    product_name?: string;
    product_name_pt?: string;
    brands?: string;
    serving_quantity?: number | string;
    nutriments?: Record<string, number | string | undefined>;
  };
  const n = pr.nutriments ?? {};
  const num = (k: string) => {
    const v = n[k];
    const x = typeof v === 'string' ? Number(v.replace(',', '.')) : v;
    return typeof x === 'number' && Number.isFinite(x) ? x : undefined;
  };
  let kcal = num('energy-kcal_100g');
  if (kcal == null) {
    const kj = num('energy_100g');
    if (kj != null) kcal = kj / 4.184;
  }
  const p = num('proteins_100g');
  const c = num('carbohydrates_100g');
  const f = num('fat_100g');
  if (kcal == null || p == null || c == null || f == null) return null;
  const serving = Number(pr.serving_quantity);
  return {
    name: (pr.product_name_pt || pr.product_name || 'Produto sem nome').trim(),
    brand: pr.brands?.split(',')[0]?.trim(),
    per100: { kcal, p, c, f, fib: num('fiber_100g') ?? 0 },
    servingG: Number.isFinite(serving) && serving > 0 ? serving : undefined,
  };
}
