import type { User } from '@supabase/supabase-js';
import { useEffect } from 'react';
import { create } from 'zustand';
import { useCoach } from '@/state/coach';
import { useDiary } from '@/state/diary';
import { useFoods } from '@/state/foods';
import { usePantry } from '@/state/pantry';
import { mergeRemote, type Coll, type Rec } from '@/state/persist';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { useProgress } from '@/state/progress';
import { kv } from './storage';
import { supabase } from './supabase';

/**
 * Sincronização local -> nuvem (Supabase).
 * O aparelho é a fonte principal; a nuvem guarda cópia e permite usar em outro aparelho.
 * Regra de conflito: vence a alteração mais recente (por registro).
 */

type SyncStatus = 'off' | 'idle' | 'syncing' | 'error';

interface SessionState {
  user: User | null;
  status: SyncStatus;
  lastSyncAt: number | null;
  error: string | null;
  set: (p: Partial<Omit<SessionState, 'set'>>) => void;
}

export const useSession = create<SessionState>((set) => ({
  user: null,
  status: supabase ? 'idle' : 'off',
  lastSyncAt: null,
  error: null,
  set: (p) => set(p),
}));

interface CollectionSpec<T extends Rec> {
  table: string;
  get: () => Coll<T>;
  merge: (remote: T[]) => void;
  date?: (r: T) => string | undefined;
}

const collections: CollectionSpec<any>[] = [
  {
    table: 'food_logs',
    get: () => useDiary.getState().entries,
    merge: (r) => useDiary.getState().replaceAll({ entries: mergeRemote(useDiary.getState().entries, r) }),
    date: (r) => r.date,
  },
  {
    table: 'day_plans',
    get: () => usePlans.getState().days,
    merge: (r) => usePlans.getState().replaceAll({ days: mergeRemote(usePlans.getState().days, r) }),
    date: (r) => r.date,
  },
  {
    table: 'favorite_meals',
    get: () => usePlans.getState().favorites,
    merge: (r) => usePlans.getState().replaceAll({ favorites: mergeRemote(usePlans.getState().favorites, r) }),
  },
  {
    table: 'weights',
    get: () => useProgress.getState().weights,
    merge: (r) => useProgress.getState().replaceAll({ weights: mergeRemote(useProgress.getState().weights, r) }),
    date: (r) => r.date,
  },
  {
    table: 'measurements',
    get: () => useProgress.getState().measures,
    merge: (r) => useProgress.getState().replaceAll({ measures: mergeRemote(useProgress.getState().measures, r) }),
    date: (r) => r.date,
  },
  {
    table: 'checkins',
    get: () => useProgress.getState().checkins,
    merge: (r) => useProgress.getState().replaceAll({ checkins: mergeRemote(useProgress.getState().checkins, r) }),
    date: (r) => r.date,
  },
  {
    table: 'custom_foods',
    get: () => useFoods.getState().custom,
    merge: (r) => useFoods.getState().replaceAll({ custom: mergeRemote(useFoods.getState().custom, r) }),
  },
];

interface SyncMeta {
  pushed: Record<string, number>;
  pulled: Record<string, number>;
  profileSent: number;
  stateHash: string;
}

const metaKey = (uid: string) => `prato.sync.${uid}`;
function readMeta(uid: string): SyncMeta {
  try {
    const raw = kv.getItem(metaKey(uid));
    if (raw) return JSON.parse(raw) as SyncMeta;
  } catch {
    // ignora
  }
  return { pushed: {}, pulled: {}, profileSent: 0, stateHash: '' };
}
function writeMeta(uid: string, m: SyncMeta) {
  kv.setItem(metaKey(uid), JSON.stringify(m));
}

function profileBlob() {
  const s = useProfile.getState();
  return {
    profile: s.profile,
    screening: s.screening,
    goals: s.goals,
    settings: s.settings,
    termsAcceptedAt: s.termsAcceptedAt,
    onboarded: s.onboarded,
    updatedAt: s.updatedAt,
  };
}

function stateBlob() {
  const p = usePantry.getState();
  const pl = usePlans.getState();
  const f = useFoods.getState();
  const d = useDiary.getState();
  return { pantry: p.items, prices: p.prices, shoppingDays: p.shoppingDays, repeat: pl.repeat, recents: f.recents, starred: f.starred, water: d.water };
}

function hash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return `${s.length}:${h}`;
}

let running = false;
let again = false;

export async function syncNow(): Promise<void> {
  const user = useSession.getState().user;
  if (!supabase || !user) return;
  if (running) {
    again = true;
    return;
  }
  running = true;
  useSession.getState().set({ status: 'syncing', error: null });
  const meta = readMeta(user.id);
  try {
    // 1) perfil (uma linha por usuário)
    const { data: remoteProfile, error: e1 } = await supabase.from('profiles').select('data, updated_at').eq('id', user.id).maybeSingle();
    if (e1) throw e1;
    const local = profileBlob();
    const remoteUpdated = Number(remoteProfile?.updated_at ?? 0);
    const remoteOnboarded = Boolean((remoteProfile?.data as { onboarded?: boolean } | undefined)?.onboarded);
    // Aparelho novo (ainda no cadastro) entrando numa conta que já tem perfil: a nuvem sempre vence.
    if (remoteProfile && (remoteUpdated > local.updatedAt || (remoteOnboarded && !local.onboarded))) {
      useProfile.getState().replaceAll({ ...(remoteProfile.data as object), draft: {}, updatedAt: remoteUpdated });
      meta.profileSent = remoteUpdated;
    } else if (local.onboarded && local.updatedAt > meta.profileSent && local.updatedAt > 0) {
      const { error } = await supabase.from('profiles').upsert({ id: user.id, data: local, updated_at: local.updatedAt });
      if (error) throw error;
      meta.profileSent = local.updatedAt;
    }

    // 2) coleções
    for (const c of collections) {
      const since = meta.pulled[c.table] ?? 0;
      const { data, error } = await supabase.from(c.table).select('id, data, updated_at').gt('updated_at', since).order('updated_at').limit(2000);
      if (error) throw error;
      if (data?.length) {
        c.merge(data.map((row) => ({ ...(row.data as object), id: row.id, updatedAt: Number(row.updated_at) })));
        meta.pulled[c.table] = Math.max(since, ...data.map((r) => Number(r.updated_at)));
      }
      const pushedSince = meta.pushed[c.table] ?? 0;
      const dirty = Object.values(c.get()).filter((r: Rec) => r.updatedAt > pushedSince);
      for (let i = 0; i < dirty.length; i += 200) {
        const chunk = dirty.slice(i, i + 200);
        const rows = chunk.map((r: Rec) => ({
          user_id: user.id,
          id: r.id,
          data: r,
          updated_at: r.updatedAt,
          deleted: !!r.deleted,
          date: c.date?.(r) ?? null,
        }));
        const { error: e2 } = await supabase.from(c.table).upsert(rows, { onConflict: 'user_id,id' });
        if (e2) throw e2;
        meta.pushed[c.table] = Math.max(meta.pushed[c.table] ?? 0, ...chunk.map((r: Rec) => r.updatedAt));
      }
    }

    // 3) estado diverso (despensa, preços, favoritos de busca)
    const blob = stateBlob();
    const h = hash(JSON.stringify(blob));
    if (h !== meta.stateHash) {
      const { data: rs } = await supabase.from('user_state').select('data, updated_at').eq('id', user.id).maybeSingle();
      if (rs && !meta.stateHash) {
        // primeiro acesso neste aparelho: traz o que está na nuvem
        const d = rs.data as ReturnType<typeof stateBlob>;
        usePantry.getState().replaceAll({ items: { ...d.pantry, ...blob.pantry }, prices: { ...d.prices, ...blob.prices }, shoppingDays: d.shoppingDays ?? 7 });
        usePlans.getState().replaceAll({ repeat: { ...d.repeat, ...blob.repeat } });
        useFoods.getState().replaceAll({ recents: blob.recents.length ? blob.recents : d.recents, starred: Array.from(new Set([...(d.starred ?? []), ...blob.starred])) });
        useDiary.getState().replaceAll({ water: { ...d.water, ...blob.water } });
      }
      const fresh = stateBlob();
      const { error } = await supabase.from('user_state').upsert({ id: user.id, data: fresh, updated_at: Date.now() });
      if (error) throw error;
      meta.stateHash = hash(JSON.stringify(fresh));
    }

    writeMeta(user.id, meta);
    useSession.getState().set({ status: 'idle', lastSyncAt: Date.now() });
  } catch (err) {
    writeMeta(user.id, meta);
    useSession.getState().set({ status: 'error', error: err instanceof Error ? err.message : String(err) });
  } finally {
    running = false;
    if (again) {
      again = false;
      setTimeout(() => void syncNow(), 500);
    }
  }
}

let timer: ReturnType<typeof setTimeout> | null = null;
function schedule() {
  if (!useSession.getState().user) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), 4000);
}

/** Liga a sincronização (chamado uma vez no layout raiz). */
export function useSync() {
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    void client.auth.getSession().then(({ data }) => {
      useSession.getState().set({ user: data.session?.user ?? null });
      if (data.session?.user) void syncNow();
    });
    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      const prev = useSession.getState().user;
      useSession.getState().set({ user: session?.user ?? null });
      if (session?.user && session.user.id !== prev?.id) void syncNow();
    });
    const unsubs = [useProfile, useDiary, usePlans, useProgress, useFoods, usePantry].map((s) => (s as { subscribe: (fn: () => void) => () => void }).subscribe(schedule));
    const interval = setInterval(() => void syncNow(), 5 * 60_000);
    return () => {
      sub.subscription.unsubscribe();
      unsubs.forEach((u) => u());
      clearInterval(interval);
    };
  }, []);
}

/** Apaga todos os dados locais (ao sair da conta, se a pessoa pedir). */
export function wipeLocalData() {
  useProfile.getState().reset();
  useDiary.getState().reset();
  usePlans.getState().reset();
  usePantry.getState().reset();
  useProgress.getState().reset();
  useFoods.getState().reset();
  useCoach.getState().clear();
  const keys: string[] = [];
  for (let i = 0; i < kv.length; i++) {
    const k = kv.key(i);
    if (k && k.startsWith('prato.sync.')) keys.push(k);
  }
  keys.forEach((k) => kv.removeItem(k));
}
