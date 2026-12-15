import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Food } from '@/core/food';
import { drop, put, storage, type Coll, type Rec } from './persist';

export type CustomFood = Food & Rec;

interface FoodsState {
  /** Alimentos criados pelo usuário ou lidos por código de barras. */
  custom: Coll<CustomFood>;
  /** Últimos alimentos usados (para registro rápido). */
  recents: string[];
  /** Alimentos favoritos (estrela). */
  starred: string[];
  saveCustom: (f: Omit<CustomFood, 'updatedAt'>) => void;
  removeCustom: (id: string) => void;
  touch: (ids: string[]) => void;
  toggleStar: (id: string) => void;
  replaceAll: (s: Partial<Pick<FoodsState, 'custom' | 'recents' | 'starred'>>) => void;
  reset: () => void;
}

export const useFoods = create<FoodsState>()(
  persist(
    (set) => ({
      custom: {},
      recents: [],
      starred: [],
      saveCustom: (f) => set((s) => ({ custom: put(s.custom, f) })),
      removeCustom: (id) => set((s) => ({ custom: drop(s.custom, id) })),
      touch: (ids) =>
        set((s) => {
          const next = [...ids, ...s.recents.filter((r) => !ids.includes(r))];
          return { recents: next.slice(0, 40) };
        }),
      toggleStar: (id) => set((s) => ({ starred: s.starred.includes(id) ? s.starred.filter((x) => x !== id) : [id, ...s.starred] })),
      replaceAll: (p) => set(p),
      reset: () => set({ custom: {}, recents: [], starred: [] }),
    }),
    { name: 'prato.foods', storage, version: 1 },
  ),
);
