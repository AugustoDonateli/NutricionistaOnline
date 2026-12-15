// Gera supabase/functions/_shared/catalog.ts a partir de src/data/foods.json e src/data/market.json.
// As funções de IA recebem só id, nome e medida caseira (texto curto e estável -> cache de prompt barato).
// Rodar sempre que o catálogo mudar:  node scripts/build_ai_catalog.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, '..');
const out = resolve(app, '../supabase/functions/_shared/catalog.ts');

const foods = JSON.parse(readFileSync(resolve(app, 'src/data/foods.json'), 'utf8'));
const market = JSON.parse(readFileSync(resolve(app, 'src/data/market.json'), 'utf8'));

const foodLines = foods
  .map((f) => {
    const m = f.unit ?? f.measures?.[0];
    const measure = m ? `${m.label}=${Math.round(m.g)}g` : '';
    const aliases = (f.aliases ?? []).filter((a) => a.toLowerCase() !== f.name.toLowerCase()).slice(0, 3);
    return [f.id, f.name + (aliases.length ? ` (${aliases.join(', ')})` : ''), Math.round(f.per100.kcal), measure].join('|');
  })
  .join('\n');

const marketLines = market
  .map((m) => [m.id, m.name, m.cat, m.unit ? `${m.unit.label}=${Math.round(m.unit.g)}g` : ''].join('|'))
  .join('\n');

const ids = foods.map((f) => f.id);
const marketIds = market.map((m) => m.id);

const src = `// ARQUIVO GERADO por app/scripts/build_ai_catalog.mjs. Não editar à mão.
// Formato das linhas de alimentos: id|nome (apelidos)|kcal por 100 g|medida caseira
// Formato das linhas do mercado: id|nome|categoria|embalagem

export const FOOD_LINES = ${JSON.stringify(foodLines)};

export const MARKET_LINES = ${JSON.stringify(marketLines)};

export const FOOD_IDS: ReadonlySet<string> = new Set(${JSON.stringify(ids)});

export const MARKET_IDS: ReadonlySet<string> = new Set(${JSON.stringify(marketIds)});
`;

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, src);
console.log(`catalog.ts: ${foods.length} alimentos, ${market.length} itens de mercado, ${src.length} bytes`);
