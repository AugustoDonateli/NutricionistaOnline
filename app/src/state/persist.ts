import { createJSONStorage } from 'zustand/middleware';
import { kv } from '@/lib/storage';

export const storage = createJSONStorage(() => kv);

/** Registro sincronizável: id único, data de alteração e exclusão lógica. */
export interface Rec {
  id: string;
  updatedAt: number;
  deleted?: boolean;
}

export type Coll<T extends Rec> = Record<string, T>;

export function put<T extends Rec>(c: Coll<T>, r: Omit<T, 'updatedAt'> & { updatedAt?: number }): Coll<T> {
  return { ...c, [r.id]: { ...(r as T), updatedAt: Date.now() } };
}

export function patch<T extends Rec>(c: Coll<T>, id: string, p: Partial<T>): Coll<T> {
  const cur = c[id];
  if (!cur) return c;
  return { ...c, [id]: { ...cur, ...p, updatedAt: Date.now() } };
}

export function drop<T extends Rec>(c: Coll<T>, id: string): Coll<T> {
  const cur = c[id];
  if (!cur) return c;
  return { ...c, [id]: { ...cur, deleted: true, updatedAt: Date.now() } };
}

export function live<T extends Rec>(c: Coll<T>): T[] {
  return Object.values(c).filter((r) => !r.deleted);
}

/** Junta registros vindos do servidor: vence o alterado por último. */
export function mergeRemote<T extends Rec>(c: Coll<T>, remote: T[]): Coll<T> {
  const next = { ...c };
  for (const r of remote) {
    const cur = next[r.id];
    if (!cur || r.updatedAt > cur.updatedAt) next[r.id] = r;
  }
  return next;
}
