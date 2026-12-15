import { createClient, processLock, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { kv } from './storage';

/**
 * Cliente do Supabase. Fica desligado (null) enquanto as variáveis públicas não estiverem configuradas:
 * o app funciona 100% no aparelho e só sincroniza quando houver conta e servidor.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: kv,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: Platform.OS === 'web',
          lock: processLock,
        },
      })
    : null;

export const cloudEnabled = supabase != null;

/** Chave pública do projeto (vai no cabeçalho apikey das chamadas às funções). */
export const publicKey = key ?? '';

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** URL de uma função do servidor (Edge Function). */
export function functionUrl(name: string): string | null {
  return url ? `${url}/functions/v1/${name}` : null;
}
