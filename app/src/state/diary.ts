import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MacrosWithFiber, MealSlot } from '@/core/types';
import { drop, patch, put, storage, type Coll, type Rec } from './persist';

export type LogSource = 'plano' | 'manual' | 'ia' | 'codigo' | 'rapido' | 'receita';

export interface LogEntry extends Rec {
  date: string;
  slot: MealSlot;
  /** Id do alimento ("rapido" para calorias avulsas). */
  foodId: string;
  grams: number;
  /** Cópia do nome e dos macros no momento do registro. */
  name: string;
  macros: MacrosWithFiber;
  source: LogSource;
  createdAt: number;
  /** Texto original quando veio da IA (ex.: "2 ovos e um pão"). */
  note?: string;
}

interface DiaryState {
  entries: Coll<LogEntry>;
  /** Água por dia (ml). */
  water: Record<string, number>;
  add: (list: Omit<LogEntry, 'updatedAt'>[]) => void;
  update: (id: string, p: Partial<LogEntry>) => void;
  remove: (id: string) => void;
  restore: (e: LogEntry) => void;
  addWater: (date: string, ml: number) => void;
  replaceAll: (s: Partial<Pick<DiaryState, 'entries' | 'water'>>) => void;
  reset: () => void;
}

export const useDiary = create<DiaryState>()(
  persist(
    (set) => ({
      entries: {},
      water: {},
      add: (list) =>
        set((s) => {
          let e = s.entries;
          for (const it of list) e = put(e, it);
          return { entries: e };
        }),
      update: (id, p) => set((s) => ({ entries: patch(s.entries, id, p) })),
      remove: (id) => set((s) => ({ entries: drop(s.entries, id) })),
      restore: (en) => set((s) => ({ entries: put(s.entries, { ...en, deleted: false }) })),
      addWater: (date, ml) => set((s) => ({ water: { ...s.water, [date]: Math.max(0, (s.water[date] ?? 0) + ml) } })),
      replaceAll: (p) => set(p),
      reset: () => set({ entries: {}, water: {} }),
    }),
    { name: 'prato.diary', storage, version: 1 },
  ),
);
