import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './persist';

export interface PantryItem {
  marketId: string;
  grams: number;
  updatedAt: number;
}

interface PantryState {
  /** Despensa: item de mercado -> gramas em casa. */
  items: Record<string, PantryItem>;
  /** Preços informados pelo usuário (R$/kg). */
  prices: Record<string, number>;
  /** Itens marcados na lista de compras. */
  checked: Record<string, boolean>;
  /** Quantos dias a lista de compras cobre. */
  shoppingDays: number;
  setItem: (marketId: string, grams: number) => void;
  addItems: (list: { marketId: string; grams: number }[]) => void;
  removeItem: (marketId: string) => void;
  setPrice: (marketId: string, pricePerKg: number | null) => void;
  toggleChecked: (marketId: string) => void;
  clearChecked: () => void;
  setShoppingDays: (n: number) => void;
  replaceItems: (items: Record<string, PantryItem>) => void;
  replaceAll: (s: Partial<Pick<PantryState, 'items' | 'prices' | 'checked' | 'shoppingDays'>>) => void;
  reset: () => void;
}

export const usePantry = create<PantryState>()(
  persist(
    (set) => ({
      items: {},
      prices: {},
      checked: {},
      shoppingDays: 7,
      setItem: (marketId, grams) =>
        set((s) => {
          const items = { ...s.items };
          if (grams <= 0) delete items[marketId];
          else items[marketId] = { marketId, grams: Math.round(grams), updatedAt: Date.now() };
          return { items };
        }),
      addItems: (list) =>
        set((s) => {
          const items = { ...s.items };
          for (const it of list) {
            const cur = items[it.marketId]?.grams ?? 0;
            items[it.marketId] = { marketId: it.marketId, grams: Math.round(cur + it.grams), updatedAt: Date.now() };
          }
          return { items };
        }),
      removeItem: (marketId) =>
        set((s) => {
          const items = { ...s.items };
          delete items[marketId];
          return { items };
        }),
      setPrice: (marketId, p) =>
        set((s) => {
          const prices = { ...s.prices };
          if (p == null || p <= 0) delete prices[marketId];
          else prices[marketId] = p;
          return { prices };
        }),
      toggleChecked: (marketId) => set((s) => ({ checked: { ...s.checked, [marketId]: !s.checked[marketId] } })),
      clearChecked: () => set({ checked: {} }),
      setShoppingDays: (shoppingDays) => set({ shoppingDays }),
      replaceItems: (items) => set({ items }),
      replaceAll: (p) => set(p),
      reset: () => set({ items: {}, prices: {}, checked: {}, shoppingDays: 7 }),
    }),
    { name: 'prato.pantry', storage, version: 1 },
  ),
);
