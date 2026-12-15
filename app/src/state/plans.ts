import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MealKind } from '@/core/food';
import type { PlannedMeal } from '@/core/planner';
import type { Plate } from '@/core/plate/compose';
import type { MealSlot } from '@/core/types';
import { drop, patch, put, storage, type Coll, type Rec } from './persist';

export interface DayPlan extends Rec {
  /** O id é a própria data (AAAA-MM-DD). */
  date: string;
  meals: PlannedMeal[];
  /** Refeições já registradas no diário a partir do plano. */
  followed: Partial<Record<MealSlot, boolean>>;
  generatedAt: number;
}

export interface FavoriteMeal extends Rec {
  name: string;
  kind: MealKind;
  plate: Plate;
  createdAt: number;
}

interface PlansState {
  days: Coll<DayPlan>;
  favorites: Coll<FavoriteMeal>;
  /** Refeições favoritas que se repetem todo dia. */
  repeat: Partial<Record<MealSlot, string>>;
  setDay: (d: Omit<DayPlan, 'updatedAt' | 'id'>) => void;
  setMeal: (date: string, slot: MealSlot, meal: PlannedMeal) => void;
  setFollowed: (date: string, slot: MealSlot, v: boolean) => void;
  clearDays: (dates: string[]) => void;
  saveFavorite: (f: Omit<FavoriteMeal, 'updatedAt'>) => void;
  removeFavorite: (id: string) => void;
  setRepeat: (slot: MealSlot, favoriteId: string | null) => void;
  replaceAll: (s: Partial<Pick<PlansState, 'days' | 'favorites' | 'repeat'>>) => void;
  reset: () => void;
}

export const usePlans = create<PlansState>()(
  persist(
    (set) => ({
      days: {},
      favorites: {},
      repeat: {},
      setDay: (d) => set((s) => ({ days: put(s.days, { ...d, id: d.date, deleted: false }) })),
      setMeal: (date, slot, meal) =>
        set((s) => {
          const cur = s.days[date];
          if (!cur || cur.deleted) {
            return { days: put(s.days, { id: date, date, meals: [meal], followed: {}, generatedAt: Date.now() }) };
          }
          const exists = cur.meals.some((m) => m.slot === slot);
          const meals = exists ? cur.meals.map((m) => (m.slot === slot ? meal : m)) : [...cur.meals, meal];
          return { days: patch(s.days, date, { meals }) };
        }),
      setFollowed: (date, slot, v) =>
        set((s) => {
          const cur = s.days[date];
          if (!cur) return s;
          return { days: patch(s.days, date, { followed: { ...cur.followed, [slot]: v } }) };
        }),
      clearDays: (dates) =>
        set((s) => {
          let d = s.days;
          for (const date of dates) d = drop(d, date);
          return { days: d };
        }),
      saveFavorite: (f) => set((s) => ({ favorites: put(s.favorites, f) })),
      removeFavorite: (id) =>
        set((s) => {
          const repeat = { ...s.repeat };
          for (const k of Object.keys(repeat) as MealSlot[]) if (repeat[k] === id) delete repeat[k];
          return { favorites: drop(s.favorites, id), repeat };
        }),
      setRepeat: (slot, id) =>
        set((s) => {
          const repeat = { ...s.repeat };
          if (id) repeat[slot] = id;
          else delete repeat[slot];
          return { repeat };
        }),
      replaceAll: (p) => set(p),
      reset: () => set({ days: {}, favorites: {}, repeat: {} }),
    }),
    { name: 'prato.plans', storage, version: 1 },
  ),
);
