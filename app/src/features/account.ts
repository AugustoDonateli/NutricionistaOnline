import { Platform } from 'react-native';
import { BRAND } from '@/brand';
import { syncNow, useSession, wipeLocalData } from '@/lib/sync';
import { functionUrl, publicKey, supabase } from '@/lib/supabase';
import { useCoach } from '@/state/coach';
import { useDiary } from '@/state/diary';
import { useFoods } from '@/state/foods';
import { usePantry } from '@/state/pantry';
import { usePlans } from '@/state/plans';
import { useProfile } from '@/state/profile';
import { useProgress } from '@/state/progress';

export class AccountError extends Error {
  constructor(
    message: string,
    public code = 'erro',
  ) {
    super(message);
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateCredentials(email: string, password: string): string | null {
  if (!EMAIL.test(email.trim())) return 'Confira o e-mail.';
  if (password.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (password.length > 72) return 'Senha longa demais (máximo 72 caracteres).';
  return null;
}

function friendly(msg: string): string {
  if (/invalid login|invalid credentials/i.test(msg)) return 'E-mail ou senha incorretos.';
  if (/email not confirmed/i.test(msg)) return 'Confirme o e-mail pelo link que enviamos e tente de novo.';
  if (/rate|too many/i.test(msg)) return 'Muitas tentativas. Espere um pouco e tente de novo.';
  if (/network|fetch/i.test(msg)) return 'Sem conexão. Confira a internet.';
  return 'Não foi possível concluir agora. Tente de novo.';
}

export async function signIn(email: string, password: string) {
  if (!supabase) throw new AccountError('Contas ainda não estão ativas nesta versão.', 'off');
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) throw new AccountError(friendly(error.message), 'login');
}

/**
 * Cria a conta. Usa a função do servidor (conta já confirmada, sem depender de e-mail);
 * se ela não existir, cai no cadastro padrão do Supabase.
 */
export async function signUp(email: string, password: string) {
  if (!supabase) throw new AccountError('Contas ainda não estão ativas nesta versão.', 'off');
  const clean = email.trim().toLowerCase();
  const url = functionUrl('signup');
  let viaFunction = false;
  if (url) {
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: publicKey }, body: JSON.stringify({ email: clean, password }) });
      const data = await res.json().catch(() => null);
      if (res.ok) viaFunction = true;
      else if (res.status !== 404) throw new AccountError(data?.error ?? 'Não foi possível criar a conta agora.', data?.code ?? 'signup');
    } catch (e) {
      if (e instanceof AccountError) throw e;
      throw new AccountError('Sem conexão. Confira a internet.', 'network');
    }
  }
  if (viaFunction) return signIn(clean, password);
  const { data, error } = await supabase.auth.signUp({ email: clean, password });
  if (error) throw new AccountError(/registered|exists/i.test(error.message) ? 'Já existe uma conta com esse e-mail. Tente entrar.' : friendly(error.message), 'signup');
  if (!data.session) throw new AccountError('Conta criada. Confirme o e-mail pelo link que enviamos e depois entre.', 'confirm');
}

export async function resetPassword(email: string) {
  if (!supabase) throw new AccountError('Contas ainda não estão ativas nesta versão.', 'off');
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) throw new AccountError(friendly(error.message), 'reset');
}

/** Sai da conta. Por padrão os dados continuam no aparelho; com wipe, apaga tudo daqui. */
export async function signOut(opts: { wipe?: boolean } = {}) {
  if (supabase) {
    if (!opts.wipe) await syncNow().catch(() => {});
    await supabase.auth.signOut().catch(() => {});
  }
  useSession.getState().set({ user: null, lastSyncAt: null, error: null });
  if (opts.wipe) wipeLocalData();
}

/** Apaga a conta e os dados na nuvem (LGPD). Os dados do aparelho também são apagados. */
export async function deleteAccount() {
  if (!supabase) throw new AccountError('Não há conta na nuvem.', 'off');
  const url = functionUrl('delete-account');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!url || !token) throw new AccountError('Entre na conta para apagá-la.', 'auth');
  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, apikey: publicKey, 'Content-Type': 'application/json' }, body: '{}' });
  } catch {
    throw new AccountError('Sem conexão. Confira a internet.', 'network');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new AccountError(body?.error ?? 'Não foi possível apagar a conta agora.', 'delete');
  }
  await supabase.auth.signOut().catch(() => {});
  useSession.getState().set({ user: null, lastSyncAt: null, error: null });
  wipeLocalData();
}

/** Tira funções e encurta fotos salvas no próprio arquivo (data URL) para o arquivo exportado. */
function plain<T>(state: T): unknown {
  return JSON.parse(
    JSON.stringify(state, (_k, v) => {
      if (typeof v === 'function') return undefined;
      if (typeof v === 'string' && v.startsWith('data:image')) return '[foto guardada no aparelho]';
      return v;
    }),
  );
}

/** Junta tudo o que o app guarda sobre a pessoa (portabilidade, LGPD art. 18). */
export function buildExport() {
  const profile = useProfile.getState();
  return {
    app: BRAND.name,
    formato: 1,
    exportadoEm: new Date().toISOString(),
    perfil: plain({ profile: profile.profile, goals: profile.goals, screening: profile.screening, settings: profile.settings, termsAcceptedAt: profile.termsAcceptedAt }),
    diario: plain(useDiary.getState()),
    cardapios: plain(usePlans.getState()),
    progresso: plain(useProgress.getState()),
    alimentosCriados: plain(useFoods.getState()),
    despensa: plain(usePantry.getState()),
    conversasCoach: plain(useCoach.getState()),
  };
}

export async function exportData(): Promise<'downloaded' | 'shared'> {
  const json = JSON.stringify(buildExport(), null, 2);
  const name = `${BRAND.name.toLowerCase()}-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 2000);
    return 'downloaded';
  }
  const FS = await import('expo-file-system/legacy');
  const Sharing = await import('expo-sharing');
  const path = `${FS.cacheDirectory}${name}`;
  await FS.writeAsStringAsync(path, json);
  await Sharing.shareAsync(path, { mimeType: 'application/json', dialogTitle: 'Seus dados' });
  return 'shared';
}
