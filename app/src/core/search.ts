import type { Food } from './food';

/** Busca de alimentos tolerante a acentos, ordem das palavras e prefixos. */

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'e', 'em', 'a', 'o', 'na', 'no', 'sem']);

export function tokens(s: string): string[] {
  return normalize(s)
    .split(' ')
    .filter((t) => t && !STOP.has(t));
}

interface Indexed {
  food: Food;
  name: string;
  words: string[];
  aliases: string[];
}

export interface SearchIndex {
  search(query: string, limit?: number, boost?: (f: Food) => number): Food[];
}

export function createSearchIndex(foods: Food[]): SearchIndex {
  const items: Indexed[] = foods.map((f) => ({
    food: f,
    name: normalize(f.name),
    words: tokens(`${f.name} ${f.brand ?? ''}`),
    aliases: (f.aliases ?? []).map(normalize),
  }));
  return {
    search(query, limit = 30, boost) {
      const q = normalize(query);
      const qt = tokens(query);
      if (!q) return [];
      const scored: { f: Food; s: number }[] = [];
      for (const it of items) {
        let s = 0;
        if (it.name === q) s += 100;
        if (it.name.startsWith(q)) s += 40;
        if (it.aliases.some((a) => a === q)) s += 60;
        else if (it.aliases.some((a) => a.startsWith(q))) s += 30;
        let matched = 0;
        for (const t of qt) {
          if (it.words.some((w) => w === t)) {
            s += 12;
            matched++;
          } else if (it.words.some((w) => w.startsWith(t))) {
            s += 8;
            matched++;
          } else if (t.length >= 4 && it.words.some((w) => w.includes(t))) {
            s += 4;
            matched++;
          } else if (it.aliases.some((a) => a.includes(t))) {
            s += 6;
            matched++;
          }
        }
        if (qt.length && matched < qt.length) {
          // todas as palavras precisam aparecer (exceto quando já casou por nome/apelido)
          if (s < 30) continue;
        }
        if (s <= 0) continue;
        // a primeira palavra do nome é a mais importante ("arroz" -> "Arroz branco" antes de "Baião...")
        if (qt.length && it.words[0]?.startsWith(qt[0])) s += 10;
        s += it.food.pop * 6;
        if (boost) s += boost(it.food);
        scored.push({ f: it.food, s });
      }
      return scored
        .sort((a, b) => b.s - a.s || a.f.name.length - b.f.name.length)
        .slice(0, limit)
        .map((x) => x.f);
    },
  };
}
