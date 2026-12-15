import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { put, storage, type Coll, type Rec } from './persist';

export interface CoachMessage extends Rec {
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  /** Mensagem com erro (não enviada). */
  failed?: boolean;
  /** Resposta gerada no aparelho, sem IA (não vai para o histórico da IA). */
  local?: boolean;
  /** Ações sugeridas pelo coach (ex.: abrir o montador). */
  actions?: { label: string; href: string }[];
}

interface CoachState {
  messages: Coll<CoachMessage>;
  /** Uso local de IA por dia (o servidor também controla). */
  usage: Record<string, number>;
  add: (m: Omit<CoachMessage, 'updatedAt'>) => void;
  update: (id: string, p: Partial<CoachMessage>) => void;
  countUse: (date: string) => void;
  clear: () => void;
  replaceAll: (s: Partial<Pick<CoachState, 'messages' | 'usage'>>) => void;
}

export const useCoach = create<CoachState>()(
  persist(
    (set) => ({
      messages: {},
      usage: {},
      add: (m) => set((s) => ({ messages: put(s.messages, m) })),
      update: (id, p) =>
        set((s) => {
          const cur = s.messages[id];
          if (!cur) return s;
          return { messages: { ...s.messages, [id]: { ...cur, ...p, updatedAt: Date.now() } } };
        }),
      countUse: (date) => set((s) => ({ usage: { ...s.usage, [date]: (s.usage[date] ?? 0) + 1 } })),
      clear: () => set({ messages: {} }),
      replaceAll: (p) => set(p),
    }),
    { name: 'prato.coach', storage, version: 1 },
  ),
);
